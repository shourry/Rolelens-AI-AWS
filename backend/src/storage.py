"""Amazon DynamoDB & Amazon S3 storage helpers for RoleLens AI."""

from __future__ import annotations

import os
import re
import uuid
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any

try:
    import boto3
    from boto3.dynamodb.conditions import Key
except ImportError:  # Allows running unit tests without boto3 installed
    boto3 = None
    Key = None

ALLOWED_CONTENT_TYPES = {
    "application/pdf": ".pdf",
    "text/plain": ".txt",
    "text/markdown": ".md",
}


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _to_dynamo(value: Any) -> Any:
    """Recursively convert floats into Decimal for DynamoDB serialization."""
    if isinstance(value, float):
        return Decimal(str(round(value, 4)))
    if isinstance(value, dict):
        return {k: _to_dynamo(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_to_dynamo(v) for v in value]
    return value


def _from_dynamo(value: Any) -> Any:
    """Recursively convert DynamoDB Decimals back to int/float."""
    if isinstance(value, Decimal):
        return int(value) if value % 1 == 0 else float(value)
    if isinstance(value, dict):
        return {k: _from_dynamo(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_from_dynamo(v) for v in value]
    return value


def _sanitize_workspace_id(raw: str | None) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9_-]", "", (raw or "default").strip())
    return cleaned[:48] or "default"


def _table():
    table_name = os.getenv("TABLE_NAME")
    if not table_name or boto3 is None:
        return None
    return boto3.resource("dynamodb").Table(table_name)


def create_presigned_upload(filename: str, content_type: str, workspace_id: str) -> dict[str, Any]:
    bucket = os.getenv("BUCKET_NAME")
    if not bucket or boto3 is None:
        return {"error": "S3 bucket is not configured in this environment."}

    safe_type = content_type if content_type in ALLOWED_CONTENT_TYPES else "text/plain"
    safe_name = re.sub(r"[^a-zA-Z0-9._-]", "_", filename or "resume.txt")[:80]
    ws = _sanitize_workspace_id(workspace_id)
    key = f"resumes/{ws}/{uuid.uuid4().hex}-{safe_name}"

    s3 = boto3.client("s3")
    upload_url = s3.generate_presigned_url(
        ClientMethod="put_object",
        Params={"Bucket": bucket, "Key": key, "ContentType": safe_type},
        ExpiresIn=300,
    )
    return {
        "uploadUrl": upload_url,
        "s3Key": key,
        "bucket": bucket,
        "expiresIn": 300,
        "contentType": safe_type,
    }


def save_analysis(workspace_id: str, analysis: dict[str, Any], metadata: dict[str, Any]) -> dict[str, Any]:
    ws = _sanitize_workspace_id(workspace_id)
    analysis_id = uuid.uuid4().hex[:12]
    created_at = _utc_now_iso()

    record = {
        "id": analysis_id,
        "type": "analysis",
        "workspaceId": ws,
        "createdAt": created_at,
        "fileName": metadata.get("fileName") or "Pasted Resume",
        "s3Key": metadata.get("s3Key") or "",
        "resumePreview": (metadata.get("resumeText") or "")[:400],
        **analysis,
    }

    table = _table()
    if table is not None:
        item = _to_dynamo({
            "pk": f"WORKSPACE#{ws}",
            "sk": f"ANALYSIS#{created_at}#{analysis_id}",
            **record,
        })
        table.put_item(Item=item)
        record["persisted"] = "dynamodb"
    else:
        record["persisted"] = "none"
    return record


def list_records(workspace_id: str, prefix: str = "ANALYSIS#", limit: int = 30) -> list[dict[str, Any]]:
    ws = _sanitize_workspace_id(workspace_id)
    table = _table()
    if table is None or Key is None:
        return []
    resp = table.query(
        KeyConditionExpression=Key("pk").eq(f"WORKSPACE#{ws}") & Key("sk").begins_with(prefix),
        ScanIndexForward=False,
        Limit=limit,
    )
    items = []
    for raw in resp.get("Items", []):
        clean = _from_dynamo(raw)
        clean.pop("pk", None)
        clean.pop("sk", None)
        items.append(clean)
    return items


def get_analysis_by_id(workspace_id: str, analysis_id: str) -> dict[str, Any] | None:
    for item in list_records(workspace_id, prefix="ANALYSIS#", limit=100):
        if item.get("id") == analysis_id:
            return item
    return None


def delete_analysis_by_id(workspace_id: str, analysis_id: str) -> bool:
    ws = _sanitize_workspace_id(workspace_id)
    table = _table()
    if table is None or Key is None:
        return False
    resp = table.query(
        KeyConditionExpression=Key("pk").eq(f"WORKSPACE#{ws}") & Key("sk").begins_with("ANALYSIS#"),
        Limit=100,
    )
    for item in resp.get("Items", []):
        if item.get("id") == analysis_id:
            table.delete_item(Key={"pk": item["pk"], "sk": item["sk"]})
            return True
    return False


def save_interview(workspace_id: str, payload: dict[str, Any]) -> dict[str, Any]:
    ws = _sanitize_workspace_id(workspace_id)
    interview_id = uuid.uuid4().hex[:12]
    created_at = _utc_now_iso()
    record = {
        "id": interview_id,
        "type": "interview",
        "workspaceId": ws,
        "createdAt": created_at,
        **payload,
    }
    table = _table()
    if table is not None:
        item = _to_dynamo({
            "pk": f"WORKSPACE#{ws}",
            "sk": f"INTERVIEW#{created_at}#{interview_id}",
            **record,
        })
        table.put_item(Item=item)
        record["persisted"] = "dynamodb"
    else:
        record["persisted"] = "none"
    return record

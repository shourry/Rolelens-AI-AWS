"""AWS Lambda HTTP API router for RoleLens AI."""

from __future__ import annotations

import json
import logging
import os
import time
from typing import Any

from bedrock_client import analyze_resume, evaluate_answer, generate_questions
from storage import (
    create_presigned_upload,
    delete_analysis_by_id,
    get_analysis_by_id,
    list_records,
    save_analysis,
    save_interview,
)

logger = logging.getLogger("rolelens")
logger.setLevel(logging.INFO)


def _cors_headers() -> dict[str, str]:
    origin = os.getenv("ALLOWED_ORIGIN", "*")
    return {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Headers": "Content-Type,Authorization,X-Workspace-Id",
        "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
    }


def _response(status: int, body: dict[str, Any]) -> dict[str, Any]:
    return {
        "statusCode": status,
        "headers": _cors_headers(),
        "body": json.dumps(body),
    }


def _parse_body(event: dict[str, Any]) -> dict[str, Any]:
    raw = event.get("body")
    if not raw:
        return {}
    if isinstance(raw, dict):
        return raw
    try:
        parsed = json.loads(raw)
        return parsed if isinstance(parsed, dict) else {}
    except json.JSONDecodeError:
        return {}


def _workspace_id(event: dict[str, Any]) -> str:
    headers = {str(k).lower(): str(v) for k, v in (event.get("headers") or {}).items()}
    return headers.get("x-workspace-id") or "public-demo"


def _log(event_name: str, **details: Any) -> None:
    logger.info(json.dumps({"event": event_name, **details}))


def lambda_handler(event: dict[str, Any], context: Any = None) -> dict[str, Any]:
    start = time.perf_counter()
    http_info = event.get("requestContext", {}).get("http", {})
    method = (http_info.get("method") or event.get("httpMethod") or "GET").upper()
    path = (event.get("rawPath") or event.get("path") or "/").rstrip("/") or "/"
    ws_id = _workspace_id(event)

    if method == "OPTIONS":
        return {"statusCode": 204, "headers": _cors_headers(), "body": ""}

    try:
        if method == "GET" and path == "/health":
            region = os.getenv("AWS_REGION") or os.getenv("AWS_DEFAULT_REGION") or "us-east-1"
            return _response(200, {
                "status": "ok",
                "service": "RoleLens AI Serverless API",
                "region": region,
                "dynamodbTable": bool(os.getenv("TABLE_NAME")),
                "s3Bucket": bool(os.getenv("BUCKET_NAME")),
                "bedrockEnabled": os.getenv("ENABLE_BEDROCK", "true").lower() == "true",
                "bedrockModelId": os.getenv("BEDROCK_MODEL_ID", "amazon.nova-lite-v1:0"),
                "cloudwatchLogging": True,
                "runtime": "python3.12",
            })

        if method == "POST" and path == "/upload-url":
            body = _parse_body(event)
            result = create_presigned_upload(
                filename=str(body.get("filename") or "resume.txt"),
                content_type=str(body.get("contentType") or "text/plain"),
                workspace_id=ws_id,
            )
            if "error" in result:
                return _response(503, result)
            _log("presigned_upload_issued", workspace=ws_id, key=result["s3Key"])
            return _response(200, result)

        if method == "POST" and path == "/analyze":
            body = _parse_body(event)
            resume_text = str(body.get("resumeText") or "").strip()
            target_role = str(body.get("targetRole") or "Cloud / AWS Engineer").strip()
            job_description = str(body.get("jobDescription") or "").strip()

            if len(resume_text) < 40:
                return _response(400, {"error": "Please provide at least 40 characters of resume content."})

            analysis = analyze_resume(resume_text, target_role, job_description)
            saved = save_analysis(
                ws_id,
                analysis,
                {
                    "fileName": str(body.get("fileName") or "Pasted Resume"),
                    "s3Key": str(body.get("s3Key") or ""),
                    "resumeText": resume_text,
                },
            )
            _log(
                "resume_analyzed",
                workspace=ws_id,
                role=target_role,
                score=saved.get("overallScore"),
                engine=saved.get("engine"),
                latencyMs=round((time.perf_counter() - start) * 1000, 1),
            )
            return _response(200, saved)

        if method == "GET" and path == "/analyses":
            items = list_records(ws_id, prefix="ANALYSIS#", limit=40)
            return _response(200, {"items": items, "count": len(items)})

        if method == "GET" and path.startswith("/analyses/"):
            analysis_id = path.split("/analyses/", 1)[1].strip("/")
            item = get_analysis_by_id(ws_id, analysis_id)
            if not item:
                return _response(404, {"error": "Analysis not found."})
            return _response(200, item)

        if method == "DELETE" and path.startswith("/analyses/"):
            analysis_id = path.split("/analyses/", 1)[1].strip("/")
            deleted = delete_analysis_by_id(ws_id, analysis_id)
            if not deleted:
                return _response(404, {"error": "Analysis not found."})
            _log("analysis_deleted", workspace=ws_id, analysisId=analysis_id)
            return _response(200, {"deleted": True, "id": analysis_id})

        if method == "POST" and path == "/interview/generate":
            body = _parse_body(event)
            result = generate_questions(
                target_role=str(body.get("targetRole") or "Cloud / AWS Engineer"),
                resume_text=str(body.get("resumeText") or ""),
                missing_skills=list(body.get("missingSkills") or []),
                count=int(body.get("count") or 5),
            )
            _log("interview_generated", workspace=ws_id, engine=result.get("engine"))
            return _response(200, result)

        if method == "POST" and path == "/interview/evaluate":
            body = _parse_body(event)
            question = str(body.get("question") or "").strip()
            answer = str(body.get("answer") or "").strip()
            target_role = str(body.get("targetRole") or "Cloud / AWS Engineer").strip()
            focus_area = str(body.get("focusArea") or "").strip()

            if len(answer) < 15:
                return _response(400, {"error": "Please write at least a short sentence for your answer."})

            evaluation = evaluate_answer(question, answer, target_role, focus_area)
            saved = save_interview(ws_id, {
                "targetRole": target_role,
                "question": question,
                "focusArea": focus_area,
                "answerPreview": answer[:300],
                **evaluation,
            })
            _log("interview_evaluated", workspace=ws_id, score=saved.get("overallScore"), engine=saved.get("engine"))
            return _response(200, saved)

        if method == "GET" and path == "/interviews":
            items = list_records(ws_id, prefix="INTERVIEW#", limit=40)
            return _response(200, {"items": items, "count": len(items)})

        return _response(404, {"error": f"Route not found: {method} {path}"})
    except Exception as exc:
        _log("unhandled_error", path=path, method=method, error=str(exc))
        return _response(500, {"error": "Internal server error. Check CloudWatch logs for details."})

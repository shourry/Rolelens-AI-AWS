"""Amazon Bedrock Converse API wrapper with graceful heuristic fallback.

When ENABLE_BEDROCK=true and the Lambda execution role has access to the
configured Bedrock model (e.g., amazon.nova-lite-v1:0), RoleLens AI enriches
its structured resume analysis and interview coaching using generative AI.

If Bedrock is disabled or the model is not yet enabled in the AWS region, the
function transparently falls back to the deterministic serverless engine and
exposes exact diagnostic metadata to the UI.
"""

from __future__ import annotations

import json
import os
import re
from typing import Any

from analyzer import (
    analyze_resume_heuristic,
    evaluate_interview_answer_heuristic,
    generate_interview_questions_heuristic,
)

try:
    import boto3
    from botocore.exceptions import BotoCoreError, ClientError
except ImportError:  # Allows running pure unit tests without boto3 installed locally
    boto3 = None
    BotoCoreError = Exception
    ClientError = Exception


def _is_enabled() -> bool:
    return os.getenv("ENABLE_BEDROCK", "true").lower() in ("1", "true", "yes") and boto3 is not None


def _model_id() -> str:
    return os.getenv("BEDROCK_MODEL_ID", "amazon.nova-lite-v1:0").strip()


def _extract_json_object(text: str) -> dict[str, Any] | None:
    if not text:
        return None
    fenced = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, re.DOTALL)
    candidate = fenced.group(1) if fenced else None
    if not candidate:
        start = text.find("{")
        end = text.rfind("}")
        if start != -1 and end > start:
            candidate = text[start : end + 1]
    if not candidate:
        return None
    try:
        parsed = json.loads(candidate)
        return parsed if isinstance(parsed, dict) else None
    except json.JSONDecodeError:
        return None


def _converse_json(system_prompt: str, user_prompt: str, max_tokens: int = 1200) -> tuple[dict[str, Any] | None, str | None]:
    if not _is_enabled():
        return None, "bedrock-disabled"
    region = os.getenv("AWS_REGION") or os.getenv("AWS_DEFAULT_REGION") or "us-east-1"
    model = _model_id()
    try:
        client = boto3.client("bedrock-runtime", region_name=region)
        response = client.converse(
            modelId=model,
            system=[{"text": system_prompt}],
            messages=[{"role": "user", "content": [{"text": user_prompt}]}],
            inferenceConfig={"maxTokens": max_tokens, "temperature": 0.3},
        )
        blocks = response.get("output", {}).get("message", {}).get("content", [])
        text = "".join(b.get("text", "") for b in blocks if isinstance(b, dict))
        parsed = _extract_json_object(text)
        if not parsed:
            return None, "bedrock-non-json-response"
        return parsed, None
    except (ClientError, BotoCoreError, Exception) as exc:  # pragma: no cover - requires live AWS
        return None, f"bedrock-fallback:{type(exc).__name__}"


def analyze_resume(resume_text: str, target_role: str, job_description: str = "") -> dict[str, Any]:
    """Run deterministic baseline scoring and optionally enrich via Amazon Bedrock."""
    base = analyze_resume_heuristic(resume_text, target_role, job_description)
    system = (
        "You are an expert technical recruiter and AWS solutions architect. "
        "Respond strictly with valid JSON containing keys: summary (string), "
        "strengths (array of up to 5 concise strings), improvements (array of up to 5 concise strings), "
        "rewrites (array of up to 3 objects with original, improved, reason), "
        "nextSteps (array of 3 concise strings)."
    )
    prompt = (
        f"Target Role: {target_role}\n"
        f"Baseline ATS Score: {base['overallScore']}/100\n"
        f"Matched Skills: {', '.join(base['matchedSkills']) or 'None'}\n"
        f"Missing Skills: {', '.join(base['missingSkills']) or 'None'}\n"
        f"Job Description:\n{job_description[:2000] or 'Not provided'}\n\n"
        f"Resume:\n{resume_text[:6000]}"
    )
    ai, err = _converse_json(system, prompt, max_tokens=1100)
    if ai:
        for key in ("summary", "strengths", "improvements", "rewrites", "nextSteps"):
            if ai.get(key):
                base[key] = ai[key]
        base["engine"] = f"bedrock:{_model_id()}"
        base["engineMode"] = "live-ai"
    else:
        base["engine"] = "serverless-heuristic"
        base["engineMode"] = "heuristic"
        base["engineNote"] = (
            "Amazon Bedrock disabled via ENABLE_BEDROCK=false."
            if err == "bedrock-disabled"
            else f"Used built-in serverless engine ({err}). Enable Bedrock model access to upgrade to live GenAI coaching."
        )
    return base


def generate_questions(
    target_role: str,
    resume_text: str = "",
    missing_skills: list[str] | None = None,
    count: int = 5,
) -> dict[str, Any]:
    fallback_questions = generate_interview_questions_heuristic(target_role, resume_text, missing_skills, count)
    system = (
        "You are a senior technical interviewer. Return strictly valid JSON: "
        '{"questions": [{"id": "q1", "category": "...", "difficulty": "Easy|Medium|Hard", '
        '"question": "...", "focusArea": "...", "tips": "..."}]}'
    )
    prompt = (
        f"Generate {count} sharp, realistic interview questions for a {target_role} candidate. "
        f"Focus on their missing skills: {', '.join(missing_skills or []) or 'general depth'}. "
        f"Resume excerpt:\n{resume_text[:4000] or 'Not provided'}"
    )
    ai, err = _converse_json(system, prompt, max_tokens=1000)
    if ai and isinstance(ai.get("questions"), list) and len(ai["questions"]) >= 3:
        return {
            "questions": ai["questions"][:count],
            "engine": f"bedrock:{_model_id()}",
            "engineMode": "live-ai",
        }
    return {
        "questions": fallback_questions,
        "engine": "serverless-heuristic",
        "engineMode": "heuristic",
        "engineNote": err,
    }


def evaluate_answer(
    question: str,
    answer: str,
    target_role: str = "Cloud / AWS Engineer",
    focus_area: str = "",
) -> dict[str, Any]:
    base = evaluate_interview_answer_heuristic(question, answer, target_role, focus_area)
    system = (
        "You are an encouraging senior interviewer evaluating a candidate answer. "
        "Return strictly valid JSON with keys: overallScore (0-100 int), "
        "rubric ({clarity, technicalDepth, starStructure} ints 0-100), "
        "verdict (string), strengths (array of strings), improvements (array of strings), "
        "idealAnswer (string)."
    )
    prompt = (
        f"Role: {target_role}\nFocus Area: {focus_area}\n"
        f"Question: {question}\nCandidate Answer: {answer[:3000]}"
    )
    ai, err = _converse_json(system, prompt, max_tokens=900)
    if ai and isinstance(ai.get("overallScore"), (int, float)):
        base.update({
            "overallScore": max(0, min(100, int(ai["overallScore"]))),
            "rubric": ai.get("rubric") or base["rubric"],
            "verdict": ai.get("verdict") or base["verdict"],
            "strengths": ai.get("strengths") or base["strengths"],
            "improvements": ai.get("improvements") or base["improvements"],
            "idealAnswer": ai.get("idealAnswer") or base["idealAnswer"],
            "engine": f"bedrock:{_model_id()}",
            "engineMode": "live-ai",
        })
    else:
        base["engine"] = "serverless-heuristic"
        base["engineMode"] = "heuristic"
        base["engineNote"] = err
    return base

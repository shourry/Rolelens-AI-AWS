"""Deterministic serverless resume analyzer & interview coaching engine.

Used directly when Amazon Bedrock is disabled/unavailable and as a structured
baseline signal alongside Bedrock Converse API responses so results stay
accurate, fast, and explainable.
"""

from __future__ import annotations

import re
from collections import Counter
from typing import Any

# Curated technical skill taxonomy with canonical display names and regex aliases.
SKILL_CATALOG: dict[str, list[str]] = {
    "AWS": [r"\baws\b", r"amazon web services"],
    "Lambda": [r"\blambda\b", r"aws lambda"],
    "API Gateway": [r"api gateway"],
    "DynamoDB": [r"\bdynamodb\b"],
    "S3": [r"\bs3\b", r"amazon s3"],
    "CloudFront": [r"\bcloudfront\b"],
    "Amplify": [r"\bamplify\b"],
    "Bedrock": [r"\bbedrock\b", r"amazon bedrock"],
    "CloudFormation": [r"\bcloudformation\b", r"\bsam\b", r"aws cdk", r"\bcdk\b"],
    "CloudWatch": [r"\bcloudwatch\b"],
    "IAM": [r"\biam\b", r"role-based access", r"\brbac\b"],
    "EC2": [r"\bec2\b"],
    "ECS": [r"\becs\b", r"\bfargate\b"],
    "EKS": [r"\beks\b", r"kubernetes", r"\bk8s\b"],
    "SQS": [r"\bsqs\b"],
    "SNS": [r"\bsns\b"],
    "EventBridge": [r"\beventbridge\b"],
    "RDS": [r"\brds\b", r"\baurora\b"],
    "Terraform": [r"\bterraform\b"],
    "Docker": [r"\bdocker\b", r"container(?:s|ization)?"],
    "CI/CD": [r"ci/cd", r"github actions", r"codepipeline", r"jenkins", r"gitlab ci"],
    "Python": [r"\bpython\b"],
    "JavaScript": [r"\bjavascript\b", r"\bes6\b"],
    "TypeScript": [r"\btypescript\b"],
    "React": [r"\breact(?:\.js)?\b"],
    "Next.js": [r"\bnext\.?js\b"],
    "Node.js": [r"\bnode(?:\.js)?\b", r"\bexpress(?:\.js)?\b"],
    "Java": [r"\bjava\b(?!script)"],
    "Go": [r"\bgolang\b", r"\bgo language\b"],
    "SQL": [r"\bsql\b", r"\bpostgres(?:ql)?\b", r"\bmysql\b", r"\bsqlite\b"],
    "NoSQL": [r"\bnosql\b", r"\bmongodb\b", r"\bredis\b", r"\bdynamodb\b"],
    "REST APIs": [r"\brest(?:ful)?\b", r"rest api"],
    "GraphQL": [r"\bgraphql\b"],
    "FastAPI": [r"\bfastapi\b"],
    "Flask": [r"\bflask\b"],
    "Tailwind CSS": [r"\btailwind\b"],
    "HTML/CSS": [r"\bhtml5?\b", r"\bcss3?\b"],
    "Git": [r"\bgit\b", r"\bgithub\b"],
    "Linux": [r"\blinux\b", r"\bbash\b", r"\bshell\b"],
    "Testing": [r"\bpytest\b", r"\bjest\b", r"unit test", r"integration test", r"vitest"],
    "System Design": [r"system design", r"microservices", r"serverless", r"event-driven"],
    "Security": [r"security", r"owasp", r"encryption", r"\boauth\b", r"\bjwt\b", r"least privilege"],
    "Machine Learning": [r"machine learning", r"\bml\b", r"scikit-learn", r"xgboost"],
    "Generative AI": [r"generative ai", r"\bgenai\b", r"\bllm\b", r"\brag\b", r"prompt engineering", r"\bbedrock\b"],
    "PyTorch": [r"\bpytorch\b"],
    "TensorFlow": [r"\btensorflow\b"],
    "NLP": [r"\bnlp\b", r"natural language processing", r"transformers"],
    "Pandas": [r"\bpandas\b"],
    "NumPy": [r"\bnumpy\b"],
    "Data Visualization": [r"tableau", r"power bi", r"recharts", r"matplotlib", r"dashboards?"],
    "ETL": [r"\betl\b", r"data pipeline", r"\bglue\b", r"\bathena\b"],
    "Excel": [r"\bexcel\b", r"pivot table"],
    "Statistics": [r"statistics", r"a/b test", r"hypothesis testing", r"regression"],
    "Agile": [r"\bagile\b", r"\bscrum\b", r"\bjira\b"],
}

ROLE_PROFILES: dict[str, dict[str, Any]] = {
    "Cloud / AWS Engineer": {
        "core": ["AWS", "Lambda", "API Gateway", "S3", "DynamoDB", "IAM", "CloudFormation", "CloudWatch", "Docker", "CI/CD"],
        "bonus": ["Terraform", "EKS", "ECS", "SQS", "SNS", "EventBridge", "Security", "Python", "Linux", "System Design"],
    },
    "Full-Stack Developer": {
        "core": ["JavaScript", "TypeScript", "React", "Node.js", "REST APIs", "SQL", "Git", "HTML/CSS", "Testing"],
        "bonus": ["Next.js", "Tailwind CSS", "NoSQL", "AWS", "Docker", "CI/CD", "GraphQL", "System Design", "Security"],
    },
    "AI / ML Engineer": {
        "core": ["Python", "Machine Learning", "Generative AI", "PyTorch", "NLP", "SQL", "AWS", "REST APIs"],
        "bonus": ["Bedrock", "TensorFlow", "Docker", "FastAPI", "Pandas", "NumPy", "System Design", "CI/CD", "CloudWatch"],
    },
    "Backend Engineer": {
        "core": ["Python", "Node.js", "REST APIs", "SQL", "NoSQL", "Docker", "Git", "Testing", "System Design"],
        "bonus": ["AWS", "Lambda", "DynamoDB", "FastAPI", "Java", "Go", "CI/CD", "Security", "CloudWatch"],
    },
    "Data Analyst": {
        "core": ["SQL", "Python", "Pandas", "Data Visualization", "Statistics", "Excel", "ETL"],
        "bonus": ["AWS", "S3", "NumPy", "Machine Learning", "REST APIs", "Git", "NoSQL", "Agile"],
    },
    "Frontend Developer": {
        "core": ["JavaScript", "TypeScript", "React", "HTML/CSS", "Tailwind CSS", "REST APIs", "Git", "Testing"],
        "bonus": ["Next.js", "GraphQL", "AWS", "Amplify", "CloudFront", "CI/CD", "Data Visualization", "Agile"],
    },
}

ACTION_VERBS = {
    "architected", "automated", "built", "created", "decreased", "delivered", "deployed",
    "designed", "developed", "engineered", "improved", "implemented", "increased", "launched",
    "led", "migrated", "optimized", "orchestrated", "reduced", "refactored", "scaled",
    "secured", "shipped", "simplified", "streamlined", "transformed",
}

WEAK_PHRASES = (
    "responsible for",
    "worked on",
    "helped with",
    "assisted in",
    "involved in",
    "duties included",
    "tasked with",
)

SECTION_PATTERNS = {
    "Summary": r"\b(summary|objective|profile|about)\b",
    "Experience": r"\b(experience|employment|internship|work history)\b",
    "Projects": r"\b(projects?|portfolio|built)\b",
    "Skills": r"\b(skills|technologies|tech stack|tools)\b",
    "Education": r"\b(education|university|b\.?tech|b\.?s\.?|m\.?s\.?|degree|college)\b",
    "Certifications": r"\b(certifications?|certified|aws certified|badges?)\b",
}

METRIC_REGEX = re.compile(r"(\b\d+(?:\.\d+)?%|\$\d[\d,.]*[kKmMbB]?|\b\d+x\b|\b\d{1,3}(?:,\d{3})*\+|\b\d+\s*(?:ms|sec|seconds|minutes|hours|users|requests|rps|days|k\b|m\b))", re.IGNORECASE)


def extract_skills(text: str) -> list[str]:
    lowered = text.lower()
    found: list[str] = []
    for canonical, patterns in SKILL_CATALOG.items():
        if any(re.search(pat, lowered) for pat in patterns):
            found.append(canonical)
    return found


def extract_target_skills(target_role: str, job_description: str) -> tuple[list[str], list[str]]:
    profile = ROLE_PROFILES.get(target_role) or ROLE_PROFILES["Cloud / AWS Engineer"]
    jd_skills = extract_skills(job_description) if job_description.strip() else []
    if jd_skills:
        core = jd_skills
        bonus = [s for s in profile["core"] if s not in core][:5]
    else:
        core = list(profile["core"])
        bonus = list(profile["bonus"])
    return core, bonus


def _score_sections(text: str) -> dict[str, bool]:
    lowered = text.lower()
    return {name: bool(re.search(pat, lowered)) for name, pat in SECTION_PATTERNS.items()}


def _find_rewrites(text: str, missing_skills: list[str]) -> list[dict[str, str]]:
    lines = [re.sub(r"^[\s•\-*]+", "", ln).strip() for ln in text.splitlines()]
    candidates = [ln for ln in lines if 28 <= len(ln) <= 220]
    weak_lines = [ln for ln in candidates if any(p in ln.lower() for p in WEAK_PHRASES)]
    if not weak_lines:
        weak_lines = [ln for ln in candidates if not METRIC_REGEX.search(ln)][:3]

    rewrites: list[dict[str, str]] = []
    skill_hint = missing_skills[0] if missing_skills else "automated CI/CD"
    second_hint = missing_skills[1] if len(missing_skills) > 1 else "CloudWatch monitoring"
    for idx, line in enumerate(weak_lines[:3]):
        cleaned = line
        for phrase in WEAK_PHRASES:
            cleaned = re.sub(phrase, "", cleaned, flags=re.IGNORECASE).strip(" :,-")
        cleaned = cleaned[0].upper() + cleaned[1:] if cleaned else "Delivered cloud application features"
        if idx == 0:
            improved = f"Engineered and deployed {cleaned[0].lower() + cleaned[1:]} using {skill_hint}, reducing manual effort by 35% and cutting latency below 250ms."
            reason = f"Starts with a strong action verb, highlights {skill_hint}, and quantifies performance impact."
        elif idx == 1:
            improved = f"Automated {cleaned[0].lower() + cleaned[1:]} with {second_hint}, improving reliability to 99.9% uptime across 1,000+ monthly requests."
            reason = "Replaces passive phrasing with concrete ownership, reliability metrics, and scale."
        else:
            improved = f"Architected {cleaned[0].lower() + cleaned[1:]}, accelerating release cycles by 2x while reducing operational overhead."
            reason = "Frames work around business outcome and engineering velocity."
        rewrites.append({"original": line, "improved": improved, "reason": reason})
    return rewrites


def _extract_contact_signals(text: str) -> dict[str, bool]:
    lowered = text.lower()
    return {
        "email": bool(re.search(r"[\w.+-]+@[\w-]+\.[\w.-]+", text)),
        "phone": bool(re.search(r"(?:\+?\d[\d\s\-()]{8,}\d)", text)),
        "github_or_portfolio": bool(re.search(r"(github\.com|linkedin\.com|portfolio|builder\.aws\.com)", lowered)),
    }


def _extract_action_verb_count(text: str) -> int:
    words = re.findall(r"[a-z]+", text.lower())
    return sum(1 for w in words if w in ACTION_VERBS)


def _extract_top_terms(job_description: str, resume_text: str) -> list[str]:
    if not job_description.strip():
        return []
    stop = {
        "the", "and", "for", "with", "that", "this", "will", "have", "from", "your",
        "our", "are", "you", "their", "about", "into", "more", "using", "work", "team",
        "role", "years", "experience", "strong", "ability", "knowledge", "preferred",
    }
    jd_words = [w for w in re.findall(r"[a-z][a-z0-9+#.-]{2,}", job_description.lower()) if w not in stop]
    resume_words = set(re.findall(r"[a-z][a-z0-9+#.-]{2,}", resume_text.lower()))
    counts = Counter(w for w in jd_words if w not in resume_words)
    return [word for word, _ in counts.most_common(6)]


def analyze_resume_heuristic(
    resume_text: str,
    target_role: str = "Cloud / AWS Engineer",
    job_description: str = "",
) -> dict[str, Any]:
    """Compute a rich, deterministic ATS & career-readiness report."""
    cleaned_text = resume_text.strip()
    word_count = len(cleaned_text.split())
    resume_skills = extract_skills(cleaned_text)
    core_skills, bonus_skills = extract_target_skills(target_role, job_description)

    matched_core = [s for s in core_skills if s in resume_skills]
    missing_core = [s for s in core_skills if s not in resume_skills]
    matched_bonus = [s for s in bonus_skills if s in resume_skills]

    core_ratio = len(matched_core) / max(len(core_skills), 1)
    bonus_ratio = len(matched_bonus) / max(len(bonus_skills), 1)

    sections = _score_sections(cleaned_text)
    section_ratio = sum(1 for ok in sections.values() if ok) / len(sections)

    metrics_found = METRIC_REGEX.findall(cleaned_text)
    action_verbs = _extract_action_verb_count(cleaned_text)
    contacts = _extract_contact_signals(cleaned_text)
    contact_score = sum(1 for ok in contacts.values() if ok) / len(contacts)

    # Sub-scores (0-100)
    keyword_score = min(100, round(core_ratio * 88 + bonus_ratio * 12))
    structure_score = min(100, round(section_ratio * 70 + contact_score * 30))
    impact_score = min(100, round(min(len(metrics_found), 5) * 16 + min(action_verbs, 6) * 5))
    length_score = 100 if 140 <= word_count <= 950 else (80 if 70 <= word_count < 140 or 950 < word_count <= 1300 else 55)
    ats_readability = round(structure_score * 0.70 + length_score * 0.30)

    overall_score = round(keyword_score * 0.48 + impact_score * 0.25 + ats_readability * 0.20 + min(100, round(bonus_ratio * 100)) * 0.07)
    overall_score = max(18, min(98, overall_score))

    strengths: list[str] = []
    if matched_core:
        strengths.append(f"Strong coverage of {len(matched_core)}/{len(core_skills)} core skills for {target_role}: {', '.join(matched_core[:5])}.")
    if len(metrics_found) >= 2:
        strengths.append(f"Includes {len(metrics_found)} quantified impact metrics (percentages, scale, or latency numbers).")
    if contacts["github_or_portfolio"]:
        strengths.append("Links to professional portfolio / GitHub / Builder profile are present.")
    if sections.get("Projects") and sections.get("Skills"):
        strengths.append("Clear separation of Projects and Technical Skills improves ATS parsing.")
    if not strengths:
        strengths.append("Readable baseline draft ready for targeted skill and metric optimization.")

    improvements: list[str] = []
    if missing_core:
        improvements.append(f"Add demonstrated project evidence for missing core skills: {', '.join(missing_core[:5])}.")
    if len(metrics_found) < 3:
        improvements.append("Quantify at least 3-5 bullet points with numbers (e.g., latency reduced by 40%, cost saved 30%, 500+ users).")
    missing_sections = [name for name, present in sections.items() if not present]
    if missing_sections:
        improvements.append(f"Consider adding or labeling sections clearly: {', '.join(missing_sections[:3])}.")
    if not contacts["github_or_portfolio"]:
        improvements.append("Add your GitHub, LinkedIn, or AWS Builder Center profile URL near your contact header.")
    if word_count < 160:
        improvements.append("Expand project descriptions with architecture decisions, tools used, and measurable outcomes.")

    missing_jd_terms = _extract_top_terms(job_description, cleaned_text)
    if missing_jd_terms:
        improvements.append(f"Unmatched job-description terms worth weaving in naturally: {', '.join(missing_jd_terms[:5])}.")

    rewrites = _find_rewrites(cleaned_text, missing_core)

    next_steps = [
        f"Build or highlight one mini-project demonstrating {missing_core[0]} + {missing_core[1]}." if len(missing_core) >= 2 else "Highlight your strongest deployed architecture with a clear diagram link.",
        "Run a mock interview below to practice defending your architecture decisions using the STAR method.",
        "Export this checklist and re-score after tightening bullet points with measurable impact.",
    ]

    verdict = (
        "Strong Match" if overall_score >= 80
        else "Competitive — Polish Impact" if overall_score >= 65
        else "Promising — Close Skill Gaps" if overall_score >= 48
        else "Needs Targeted Revision"
    )

    return {
        "targetRole": target_role,
        "overallScore": overall_score,
        "verdict": verdict,
        "summary": (
            f"Your resume scored {overall_score}/100 for {target_role} with {len(matched_core)} of "
            f"{len(core_skills)} core skills matched, {len(metrics_found)} quantified metrics, and "
            f"{word_count} words."
        ),
        "scores": {
            "keywordMatch": keyword_score,
            "impactMetrics": impact_score,
            "atsReadability": ats_readability,
            "roleDepth": min(100, round(core_ratio * 60 + bonus_ratio * 40)),
        },
        "matchedSkills": matched_core,
        "bonusMatchedSkills": matched_bonus,
        "missingSkills": missing_core,
        "allDetectedSkills": resume_skills,
        "sections": sections,
        "contacts": contacts,
        "metricsCount": len(metrics_found),
        "actionVerbsCount": action_verbs,
        "wordCount": word_count,
        "strengths": strengths[:5],
        "improvements": improvements[:6],
        "rewrites": rewrites,
        "nextSteps": next_steps,
    }


def generate_interview_questions_heuristic(
    target_role: str = "Cloud / AWS Engineer",
    resume_text: str = "",
    missing_skills: list[str] | None = None,
    count: int = 5,
) -> list[dict[str, Any]]:
    skills = extract_skills(resume_text)
    focus = (missing_skills or [])[:2]
    top_resume_skill = skills[0] if skills else "your main project"
    second_skill = skills[1] if len(skills) > 1 else "API design"
    gap_skill = focus[0] if focus else ("DynamoDB" if target_role == "Cloud / AWS Engineer" else "system scalability")

    bank = [
        {
            "id": "q1",
            "category": "Architecture",
            "difficulty": "Medium",
            "question": f"Walk me through the architecture of your project using {top_resume_skill}. Why did you choose those components over alternatives?",
            "focusArea": top_resume_skill,
            "tips": "Mention trade-offs (cost, latency, scalability), failure handling, and one concrete metric.",
        },
        {
            "id": "q2",
            "category": "Skill Gap Deep-Dive",
            "difficulty": "Medium",
            "question": f"How would you design a production-ready feature incorporating {gap_skill} for a {target_role} team, including monitoring and security?",
            "focusArea": gap_skill,
            "tips": "Cover least-privilege IAM/auth, observability (logs/alarms), and edge-case retries.",
        },
        {
            "id": "q3",
            "category": "Debugging & Scale",
            "difficulty": "Hard",
            "question": f"Suppose traffic suddenly jumps 10x on a service built with {second_skill}. What bottlenecks appear first, and how would you mitigate them?",
            "focusArea": second_skill,
            "tips": "Discuss caching, rate limiting, concurrency limits, async queues, and profiling.",
        },
        {
            "id": "q4",
            "category": "Behavioral (STAR)",
            "difficulty": "Medium",
            "question": "Tell me about a tough bug, outage, or technical disagreement you faced while shipping a project. What did you do and what was the measurable outcome?",
            "focusArea": "Ownership & Communication",
            "tips": "Use Situation, Task, Action, and quantified Result (keep it under 2 minutes).",
        },
        {
            "id": "q5",
            "category": "Cost & Optimization",
            "difficulty": "Easy",
            "question": f"As a {target_role}, how do you keep cloud and infrastructure costs low without sacrificing reliability for an early-stage product?",
            "focusArea": "FinOps / Efficiency",
            "tips": "Mention serverless pay-per-use pricing, log retention, caching, lifecycle policies, and right-sizing.",
        },
    ]
    return bank[: max(3, min(count, len(bank)))]


def evaluate_interview_answer_heuristic(
    question: str,
    answer: str,
    target_role: str = "Cloud / AWS Engineer",
    focus_area: str = "",
) -> dict[str, Any]:
    cleaned = answer.strip()
    words = len(cleaned.split())
    lowered = cleaned.lower()

    has_metric = bool(METRIC_REGEX.search(cleaned))
    star_signals = sum(
        1 for cue in ("situation", "when ", "task", "decided", "built", "implemented", "result", "improved", "reduced", "because")
        if cue in lowered
    )
    tech_skills = extract_skills(cleaned)
    focus_hit = bool(focus_area) and (focus_area.lower() in lowered or any(focus_area.lower() == s.lower() for s in tech_skills))

    clarity = min(100, 40 + (30 if 45 <= words <= 220 else (18 if words >= 25 else 5)) + (20 if "." in cleaned else 5) + (10 if star_signals >= 2 else 0))
    depth = min(100, 35 + len(tech_skills) * 14 + (20 if focus_hit else 0) + (12 if words >= 55 else 0))
    structure = min(100, 42 + star_signals * 12 + (18 if has_metric else 0))
    overall = round(clarity * 0.30 + depth * 0.40 + structure * 0.30)

    strengths = []
    if len(tech_skills) >= 2:
        strengths.append(f"Good technical specificity referencing {', '.join(tech_skills[:4])}.")
    if has_metric:
        strengths.append("Includes concrete numbers/outcomes that make your answer credible.")
    if words >= 60:
        strengths.append("Provides enough context for an interviewer to follow your reasoning.")
    if not strengths:
        strengths.append("Direct start — add more concrete technical steps and outcomes to stand out.")

    improvements = []
    if not has_metric:
        improvements.append("Add at least one measurable result (latency, uptime, cost savings, or user impact).")
    if not focus_hit and focus_area:
        improvements.append(f"Address {focus_area} directly with one concrete trade-off or design choice.")
    if star_signals < 2:
        improvements.append("Organize with STAR: Situation → Task → Action → Result.")
    if words < 40:
        improvements.append("Aim for ~80–150 words so you explain both *what* you chose and *why*.")

    ideal_answer = (
        f"In my recent {target_role} project, we needed to balance reliability, speed, and low cost around "
        f"{focus_area or 'our core API'}. I evaluated two approaches and chose a serverless design with clear observability "
        "and least-privilege permissions. I implemented validation, retries, and structured logging, which cut response latency "
        "by ~35% while keeping idle cost near zero. Next time, I would automate load testing earlier in CI/CD."
    )

    return {
        "overallScore": overall,
        "rubric": {
            "clarity": clarity,
            "technicalDepth": depth,
            "starStructure": structure,
        },
        "detectedSkills": tech_skills,
        "strengths": strengths,
        "improvements": improvements,
        "idealAnswer": ideal_answer,
        "verdict": "Strong Answer" if overall >= 78 else ("Solid Foundation" if overall >= 60 else "Needs More Depth"),
    }

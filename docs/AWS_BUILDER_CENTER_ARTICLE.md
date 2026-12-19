# Building RoleLens AI: A Serverless Resume Analyzer & GenAI Interview Copilot on AWS

> **Tags to add on AWS Builder Center:** `aws-winter-league-2026`, `serverless`, `amazon-bedrock`, `aws-lambda`, `dynamodb`, `amplify`, `generative-ai`, `react`
>
> *Before publishing on [builder.aws.com](https://builder.aws.com), replace the placeholder links (`<LIVE_AMPLIFY_URL>`, `<GITHUB_REPO_URL>`) and paste your own screenshots where marked!*

---

## Introduction

As a student preparing for cloud and software engineering roles, I noticed a recurring problem: most resumes don't fail because of a lack of effort — they fail because of **missing role keywords**, **weak passive bullet points**, and **unpreparedness for architecture trade-off questions** in interviews.

For the **AWS Winter League 2026 Main Challenge (Build with AWS)**, I built **RoleLens AI** — a full-stack serverless web application that analyzes resumes against target roles or job descriptions, surfaces exact skill gaps, rewrites weak bullets with measurable impact, archives original resumes securely in Amazon S3, and runs tailored mock interviews powered by Amazon Bedrock.

- **Live Demo:** https://rolelens-ai-aws.amplify.app/
- **Source Code (GitHub):** https://github.com/shourry/Rolelens-AI-AWS

*[Insert Screenshot 1: RoleLens AI Dashboard Overview showing `AWS Live` badge]*

---

## Concept & Key Features

RoleLens AI brings the entire job-prep loop into one fast, clean cloud workspace:

1. **ATS & Skill-Gap Dashboard** — Tracks saved analyses, average/best ATS scores, score trajectory across resume revisions, and top recurring missing skills.
2. **Resume & Job Description Analyzer** — Supports pasting text or uploading `.pdf`, `.txt`, and `.md` files. Client-side PDF parsing extracts text cleanly in the browser while the original document is uploaded directly to a private **Amazon S3** bucket via a short-lived presigned URL.
3. **Actionable Bullet Rewrites & Export** — Flags weak phrasing (e.g., *"worked on"*, *"responsible for"*), suggests stronger quantified impact bullets, checks section completeness, and exports a downloadable Markdown report.
4. **AI Mock Interview Coach** — Generates 5 targeted questions (Architecture, Skill-Gap Deep Dive, Scale & Debugging, Behavioral STAR, and Cloud FinOps) grounded in the candidate's missing skills, then scores responses across **Clarity**, **Technical Depth**, and **STAR Structure**.
5. **History & Live Diagnostics** — Persists all analyses and scored interviews in **Amazon DynamoDB** and includes a dedicated **AWS Architecture** view showing real-time `/health` telemetry.

*[Insert Screenshot 2: Resume Analyzer results with Score Ring, Matched/Missing skills, and rewritten bullets]*

---

## Architecture & AWS Services Used

My goal was to design a **genuinely cloud-native, zero-idle-cost, Free-Tier-friendly architecture** with Infrastructure as Code and least-privilege IAM permissions.

```text
React + Vite SPA (AWS Amplify Hosting)
   │
   ├── POST /upload-url ──▶ API Gateway (HTTP API) ──▶ AWS Lambda (Python 3.12 arm64)
   │                                                        └── Generates S3 Presigned PUT URL
   ├── PUT resume file  ──────────────────────────────────▶ Amazon S3 (Private, SSE-S3, 30-day TTL)
   │
   ├── POST /analyze ─────▶ API Gateway ──▶ AWS Lambda ──▶ Amazon Bedrock (Converse API, Nova Lite)
   │                                             │            └── Graceful heuristic fallback
   │                                             ├────────▶ Amazon DynamoDB (Single-table NoSQL)
   │                                             └────────▶ Amazon CloudWatch (Structured JSON logs)
   │
   └── POST /interview/* ─▶ API Gateway ──▶ AWS Lambda ──▶ Bedrock + DynamoDB
```

| AWS Service | How It Is Used Meaningfully |
| --- | --- |
| **AWS Amplify Hosting** | Builds and hosts the React + Vite frontend over HTTPS with automated GitHub CI/CD via `amplify.yml`. |
| **Amazon API Gateway (HTTP API)** | Low-latency, cost-efficient REST edge routing `/health`, `/upload-url`, `/analyze`, `/analyses`, `/interview/generate`, `/interview/evaluate`, and `/interviews` with CORS. |
| **AWS Lambda (Python 3.12, arm64)** | Unified serverless compute layer using **zero external pip dependencies** (standard library + built-in `boto3`) for sub-second cold starts and tiny deployments. |
| **Amazon Bedrock (Converse API)** | Enriches resume feedback, bullet rewrites, and mock interview evaluations with `amazon.nova-lite-v1:0` (configurable via parameter) with an automatic deterministic fallback. |
| **Amazon DynamoDB** | Single-table `PAY_PER_REQUEST` design (`pk = WORKSPACE#<id>`, `sk = ANALYSIS#<iso>#<id>` / `INTERVIEW#<iso>#<id>`) with point-in-time recovery enabled. |
| **Amazon S3** | Private, SSE-S3 encrypted bucket with public access blocked, CORS restricted to allowed origins, presigned PUT uploads, and a 30-day lifecycle expiration rule. |
| **Amazon CloudWatch** | Captures structured JSON logs (event name, target role, score, engine mode, latency in ms) with 14-day retention. |
| **AWS SAM / CloudFormation** | Defines every resource, IAM policy, and output declaratively in `backend/template.yaml`. |

*[Insert Screenshot 3: AWS Architecture page inside the app + AWS Console DynamoDB/CloudWatch snippet]*

---

## Key Engineering Decisions

### 1. Client-Side PDF Extraction + Direct S3 Presigned Uploads
Bundling heavy native PDF libraries into AWS Lambda increases package size, breaks cross-platform Windows/Linux deploys, and slows cold starts. Instead, RoleLens AI extracts text cleanly in the browser using `pdfjs-dist` and uploads the original file directly to **Amazon S3** using a 5-minute presigned `PUT` URL from Lambda. That keeps the Lambda artifact tiny and removes binary payloads from API Gateway.

### 2. Zero-Dependency Python Lambda with Graceful GenAI Fallback
The backend uses only Python's standard library and the built-in `boto3` SDK. For generative AI, `bedrock_client.py` calls the unified **Amazon Bedrock Converse API**. First, a deterministic baseline engine (`analyzer.py`) computes explainable ATS scores, skill matches, and section checks; then Bedrock enriches the summary, bullet rewrites, and coaching feedback. If Bedrock is disabled or model access isn't enabled in the region yet, the endpoint gracefully falls back to the serverless heuristic engine instead of failing with HTTP 500 — and transparently reports which engine answered.

### 3. Single-Table DynamoDB Design (`PAY_PER_REQUEST`)
Storing both resume analyses and interview evaluations in one DynamoDB table keyed by `WORKSPACE#<id>` and prefixed sort keys (`ANALYSIS#...`, `INTERVIEW#...`) keeps querying fast, avoids table sprawl, and costs $0 at low/student traffic thanks to on-demand billing.

---

## Tech Stack Summary

- **Frontend:** React 19, Vite 6, Tailwind CSS v4, Recharts, Lucide Icons, `pdfjs-dist`
- **Backend:** Python 3.12 (`arm64`), AWS Lambda, `boto3`
- **Infrastructure & CI/CD:** AWS SAM / CloudFormation (`backend/template.yaml`), AWS Amplify Hosting (`amplify.yml`), GitHub
- **AI / Data / Security:** Amazon Bedrock (Converse API), Amazon DynamoDB, Amazon S3 (SSE-S3 + Presigned URLs), Amazon CloudWatch, IAM Least Privilege

---

## What I Learned & Next Steps

Building RoleLens AI reinforced how fast you can go from idea to a production-structured web application with **AWS serverless primitives**. Declaring S3, DynamoDB, Lambda, HTTP API, CloudWatch retention, and IAM policies inside a single `template.yaml` made deployment repeatable and auditable.

**Planned next enhancements:**
- Add **Amazon Cognito** authentication to replace browser-generated workspace IDs with verified user accounts.
- Add **Amazon Textract** async processing for scanned/image-based PDF resumes uploaded to S3.
- Trigger **AWS Step Functions** or **EventBridge** workflows for automated weekly progress summaries.

---

## Try It Yourself

1. Clone the repository: `https://github.com/shourry/Rolelens-AI-AWS`
2. Deploy the backend in **AWS CloudShell** or locally using `sam build && sam deploy --guided` inside `backend/`.
3. Connect the repo to **AWS Amplify Hosting** and set `VITE_API_BASE_URL` to your API Gateway output URL.
4. Explore the live app, run a resume scan, and practice your next cloud interview!

Thank you to the AWS Winter League 2026 organizers and community for this challenge — feedback and suggestions are always welcome in the comments!

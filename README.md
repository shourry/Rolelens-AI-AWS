# RoleLens AI — Serverless Resume Analyzer & Interview Copilot on AWS

> Built for **AWS Winter League 2026 — Main Challenge: Build with AWS**
>
> **Live Demo:** https://rolelens-ai-aws.amplify.app/ | **GitHub:** https://github.com/shourry/Rolelens-AI-AWS

**RoleLens AI** is a full-stack serverless web application that helps students and developers optimize their resumes, uncover skill gaps against real job descriptions, rewrite weak bullet points with quantified impact, and practice tailored mock interviews — all backed by meaningful, Free-Tier-friendly AWS services.

---

## Features

- **Dashboard Overview** — Track saved analyses, average/best ATS scores, readiness trajectory chart, and top recurring skill gaps.
- **Resume & Job Description Analyzer** — Upload `.pdf`, `.txt`, or `.md` resumes (text extracted client-side via `pdfjs-dist`; original file archived securely via **Amazon S3 presigned URLs**) or paste text directly. Returns ATS score, keyword coverage, sub-scores, section checklist, rewritten bullet points, and Markdown export.
- **AI Mock Interview Coach** — Generates role-specific architecture, debugging, behavioral (STAR), and FinOps questions targeting your exact missing skills, then scores your answers with a rubric and model response.
- **History & Cloud Persistence** — Saves analyses and scored interviews in **Amazon DynamoDB** (`PAY_PER_REQUEST` single-table design) with view and delete actions.
- **Built-in AWS Architecture & Diagnostics Page** — Shows live `/health` status, connected AWS region, API endpoint, and active Bedrock model vs. heuristic fallback mode.
- **Dual-Mode Resilience** — Works seamlessly in **Live Amazon Bedrock mode** (`amazon.nova-lite-v1:0` or any Converse-compatible model) and gracefully falls back to the built-in serverless heuristic engine when Bedrock is disabled or unavailable.

---

## AWS Services Used

| AWS Service | Role in RoleLens AI |
| --- | --- |
| **AWS Amplify Hosting** | Global HTTPS hosting and GitHub CI/CD for the React + Vite frontend (`amplify.yml`). |
| **Amazon API Gateway (HTTP API)** | Low-latency REST entry point with CORS for all frontend-to-backend endpoints. |
| **AWS Lambda (Python 3.12, arm64)** | Serverless compute with **zero external pip dependencies** (stdlib + built-in `boto3`). |
| **Amazon Bedrock (Converse API)** | Generative AI coaching, bullet rewrites, and interview answer evaluation. |
| **Amazon DynamoDB** | Serverless NoSQL single-table storage (`PAY_PER_REQUEST`, PITR enabled). |
| **Amazon S3** | Private, encrypted bucket storing uploaded resume documents via short-lived presigned PUT URLs + 30-day lifecycle expiration. |
| **Amazon CloudWatch** | Structured JSON logs for request latency, engine mode, and error observability (14-day retention). |
| **AWS SAM / CloudFormation** | Complete Infrastructure as Code (`backend/template.yaml`) with least-privilege IAM policies. |

---

## Architecture Flow

```text
Browser (React + Vite on AWS Amplify Hosting)
   │
   ├── 1. POST /upload-url ──▶ API Gateway ──▶ AWS Lambda ──▶ S3 Presigned PUT URL
   ├── 2. PUT file directly ────────────────────────────────▶ Amazon S3 (Private, SSE-S3)
   │
   ├── 3. POST /analyze ─────▶ API Gateway ──▶ AWS Lambda ──▶ Amazon Bedrock (Converse API)
   │                                               │           └── fallback: heuristic engine
   │                                               ├────────▶ Amazon DynamoDB (Save report)
   │                                               └────────▶ Amazon CloudWatch (JSON logs)
   │
   └── 4. POST /interview/* ─▶ API Gateway ──▶ AWS Lambda ──▶ Bedrock + DynamoDB
```

---

## Quick Start (Local)

### 1. Run the Frontend Locally

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Without `VITE_API_BASE_URL` set, the app runs cleanly in **Preview Mode** using `localStorage` and the client-side heuristic engine.

### 2. Run Backend Unit Tests

```bash
python -m unittest discover -s backend/tests -v
```

---

## Deploying to AWS (Free-Tier Friendly)

See **[`docs/DEPLOYMENT_GUIDE.md`](docs/DEPLOYMENT_GUIDE.md)** for the full step-by-step instructions covering:
1. Deploying the serverless backend with **AWS SAM CLI** (or CloudFormation Console)
2. Enabling **Amazon Bedrock** model access (optional — works without it too!)
3. Connecting GitHub to **AWS Amplify Hosting** and setting `VITE_API_BASE_URL`
4. Publishing your technical article on **AWS Builder Center** using [`docs/AWS_BUILDER_CENTER_ARTICLE.md`](docs/AWS_BUILDER_CENTER_ARTICLE.md)

---

## Repository Structure

```text
├── amplify.yml                        # AWS Amplify Hosting build spec
├── backend/
│   ├── template.yaml                  # AWS SAM / CloudFormation IaC
│   ├── samconfig.toml.example         # Example SAM deploy config
│   ├── src/
│   │   ├── handler.py                 # Lambda HTTP API router
│   │   ├── analyzer.py                # Deterministic ATS & interview engine
│   │   ├── bedrock_client.py          # Amazon Bedrock Converse API + fallback
│   │   └── storage.py                 # DynamoDB CRUD + S3 presigned URLs
│   └── tests/
│       └── test_analyzer.py           # Backend unit tests
├── frontend/                          # React 19 + Vite + Tailwind CSS v4
└── docs/
    ├── DEPLOYMENT_GUIDE.md            # Step-by-step AWS deployment guide
    └── AWS_BUILDER_CENTER_ARTICLE.md  # Ready-to-publish Builder Center post
```

---

## License

MIT — built for learning, experimentation, and the AWS Winter League 2026 community.

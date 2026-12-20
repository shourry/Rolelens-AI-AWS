# Building RoleLens AI: A Serverless Resume Analyzer & Interview Copilot on AWS

> **Tags to add on AWS Builder Center:** `aws-winter-league-2026`, `aws-amplify`, `serverless`, `aws-lambda`, `dynamodb`, `amazon-s3`, `aws-sam`, `react`
>
> *Replace the 3 `*[Insert Screenshot ...]*` lines with your screenshots, then click **Publish** right away!*

---

## Introduction

As a student preparing for cloud and software engineering roles, I noticed a recurring problem: most resumes don't fail because of a lack of effort — they fail because of **missing role keywords**, **weak passive bullet points**, and **unpreparedness for architecture trade-off questions** in interviews.

For the **AWS Winter League 2026 Main Challenge (Build with AWS)**, I built **RoleLens AI** — a full-stack serverless web application deployed live on **AWS Amplify Hosting**, with a complete **AWS SAM / CloudFormation** serverless backend (`API Gateway`, `Lambda`, `DynamoDB`, `S3`, `CloudWatch`, and optional `Amazon Bedrock`) ready for one-command deployment.

- **Live Demo (AWS Amplify Hosting):** https://rolelens-ai-aws.amplify.app/
- **Source Code (GitHub):** https://github.com/shourry/Rolelens-AI-AWS

*[Insert Screenshot 1: RoleLens AI Dashboard Overview live on rolelens-ai-aws.amplify.app]*

---

## Concept & Key Features

RoleLens AI brings the entire job-prep loop into one fast, clean cloud workspace:

1. **ATS & Skill-Gap Dashboard** — Tracks saved analyses, average/best ATS scores, score trajectory across resume revisions, and top recurring missing skills.
2. **Resume & Job Description Analyzer** — Supports pasting text or uploading `.pdf`, `.txt`, and `.md` files. Client-side PDF parsing (`pdfjs-dist`) extracts text cleanly in the browser while the backend supports archiving the original file directly to a private **Amazon S3** bucket via short-lived presigned URLs.
3. **Actionable Bullet Rewrites & Export** — Flags weak phrasing (e.g., *"worked on"*, *"responsible for"*), suggests stronger quantified impact bullets, checks section completeness, and exports a downloadable Markdown report.
4. **Mock Interview Coach** — Generates 5 targeted questions (Architecture, Skill-Gap Deep Dive, Scale & Debugging, Behavioral STAR, and Cloud FinOps) grounded in the candidate's missing skills, then scores responses across **Clarity**, **Technical Depth**, and **STAR Structure** with a model answer.
5. **History & Built-In Architecture Diagnostics** — Stores evaluation history and includes an interactive **AWS Architecture** page displaying real-time backend connectivity, region, API endpoint, and service status.

*[Insert Screenshot 2: Resume Analyzer results showing Score Ring, Matched/Missing skills, and rewritten bullets]*

---

## Deployment Status & Dual-Mode Design

- **Currently Live (AWS Amplify Hosting):** The React + Vite + Tailwind CSS application is deployed globally over HTTPS via **AWS Amplify Hosting** (`amplify.yml`) with continuous deployment from GitHub at https://rolelens-ai-aws.amplify.app/.
- **Resilient Preview Fallback + Complete AWS Backend:** Because my newly created AWS account was still undergoing standard account verification during the submission window, the live frontend currently runs in **Preview Mode** (a client-side mirror of the exact Lambda scoring engine with `localStorage` persistence so judges can test every feature immediately). The complete serverless backend — **API Gateway, AWS Lambda (Python 3.12), DynamoDB, S3, CloudWatch, and optional Amazon Bedrock** — is implemented, unit-tested, and defined as Infrastructure as Code in `backend/template.yaml`, ready to connect via a single `VITE_API_BASE_URL` environment variable once account verification completes.

---

## Architecture & AWS Services Used

My goal was to design a **genuinely cloud-native, zero-idle-cost, Free-Tier-friendly architecture** with Infrastructure as Code and least-privilege IAM permissions.

```text
React + Vite SPA (AWS Amplify Hosting — LIVE)
   │
   ├── POST /upload-url ──▶ API Gateway (HTTP API) ──▶ AWS Lambda (Python 3.12 arm64)
   │                                                        └── Generates S3 Presigned PUT URL
   ├── PUT resume file  ──────────────────────────────────▶ Amazon S3 (Private, SSE-S3, 30-day TTL)
   │
   ├── POST /analyze ─────▶ API Gateway ──▶ AWS Lambda ──▶ Deterministic Engine + Optional Bedrock
   │                                             ├────────▶ Amazon DynamoDB (Single-table NoSQL)
   │                                             └────────▶ Amazon CloudWatch (Structured JSON logs)
   │
   └── POST /interview/* ─▶ API Gateway ──▶ AWS Lambda ──▶ Scoring Engine / Bedrock + DynamoDB
```

| AWS Service | Role in RoleLens AI | Status |
| --- | --- | --- |
| **AWS Amplify Hosting** | Builds and hosts the React + Vite frontend over HTTPS with automated GitHub CI/CD via `amplify.yml`. | Live |
| **Amazon API Gateway (HTTP API)** | Low-latency REST edge routing `/health`, `/upload-url`, `/analyze`, `/analyses`, `/interview/generate`, `/interview/evaluate`, and `/interviews` with CORS. | IaC Ready (`template.yaml`) |
| **AWS Lambda (Python 3.12, arm64)** | Unified serverless compute layer using **zero external pip dependencies** (standard library + built-in `boto3`) for fast cold starts and clean deployments. | Coded & Unit-Tested |
| **Amazon DynamoDB** | Single-table `PAY_PER_REQUEST` design (`pk = WORKSPACE#<id>`, `sk = ANALYSIS#<iso>#<id>` / `INTERVIEW#<iso>#<id>`) with point-in-time recovery. | IaC Ready (`template.yaml`) |
| **Amazon S3** | Private, SSE-S3 encrypted bucket with public access blocked, CORS restricted to allowed origins, presigned PUT uploads, and a 30-day lifecycle expiration rule. | IaC Ready (`template.yaml`) |
| **Amazon CloudWatch** | Captures structured JSON logs (event name, target role, score, engine mode, latency in ms) with 14-day Free-Tier-friendly retention. | IaC Ready (`template.yaml`) |
| **Amazon Bedrock (Optional)** | Converse API wrapper (`amazon.nova-lite-v1:0`, disabled by default via `EnableBedrock=false` to stay strictly zero-cost) with automatic deterministic fallback. | Coded (Optional) |
| **AWS SAM / CloudFormation** | Declaratively defines all backend resources, IAM policies, and outputs in `backend/template.yaml`. | Verified & Ready |

*[Insert Screenshot 3: AWS Amplify successful deployment screen + Mock Interview Coach evaluation]*

---

## Key Engineering Decisions

### 1. Client-Side PDF Extraction + Direct S3 Presigned Uploads
Bundling heavy native PDF libraries into AWS Lambda increases package size, breaks cross-platform Windows/Linux deploys, and slows cold starts. Instead, RoleLens AI extracts text cleanly in the browser using `pdfjs-dist` and uploads the original file directly to **Amazon S3** using a 5-minute presigned `PUT` URL from Lambda. That keeps the Lambda deployment package tiny and keeps binary payloads off API Gateway.

### 2. Zero-Dependency Python Lambda with Cost-Safe Dual-Mode Engine
The backend (`backend/src/`) uses only Python's standard library and built-in `boto3`. Deterministic scoring runs first (`analyzer.py`), and `bedrock_client.py` optionally enriches output via the **Amazon Bedrock Converse API**. Setting `EnableBedrock=false` by default guarantees **zero unexpected AI token charges** while keeping the app 100% functional. All 4 backend unit tests pass locally (`python -m unittest discover -s backend/tests -v`).

### 3. Single-Table DynamoDB Design (`PAY_PER_REQUEST`)
Storing both resume analyses and interview evaluations in one DynamoDB table keyed by `WORKSPACE#<id>` and prefixed sort keys (`ANALYSIS#...`, `INTERVIEW#...`) keeps querying fast, avoids table sprawl, and stays within the DynamoDB Always Free tier at student/portfolio traffic.

### 4. Built-In Resilience (Preview Mode + Seamless Switch to Live AWS)
By mirroring the analysis contract in the frontend when `VITE_API_BASE_URL` is unset, users and judges can immediately test every workflow on the live **AWS Amplify** deployment — and switching to the live Lambda/DynamoDB/S3 backend requires only setting one environment variable in Amplify and redeploying.

---

## Tech Stack Summary

- **Frontend:** React 19, Vite 6, Tailwind CSS v4, Recharts, Lucide Icons, `pdfjs-dist`
- **Backend:** Python 3.12 (`arm64`), AWS Lambda, `boto3`
- **Hosting & CI/CD:** AWS Amplify Hosting (`amplify.yml`), GitHub
- **IaC / Data / Security:** AWS SAM (`backend/template.yaml`), Amazon API Gateway, Amazon DynamoDB, Amazon S3 (SSE-S3 + Presigned URLs), Amazon CloudWatch, optional Amazon Bedrock, IAM Least Privilege

---

## What I Learned & Next Steps

Building RoleLens AI taught me how to design a real cloud-native full-stack application with **AWS Amplify Hosting**, **serverless APIs**, **Infrastructure as Code**, and **cost-safe Free-Tier guardrails** — as well as the practical value of planning resilient fallbacks and starting AWS account verification early!

**Planned next enhancements once account verification clears:**
- Connect the deployed `backend/template.yaml` stack in `us-east-1` by setting `VITE_API_BASE_URL` in AWS Amplify.
- Add **Amazon Cognito** authentication for verified user accounts instead of browser-generated workspace IDs.
- Add **Amazon Textract** async processing for scanned/image-based PDF resumes uploaded to S3.

---

## Try It Yourself

1. Open the live app on AWS Amplify: https://rolelens-ai-aws.amplify.app/
2. Explore the code on GitHub: https://github.com/shourry/Rolelens-AI-AWS
3. Deploy the backend in **AWS CloudShell** (`us-east-1`):
   ```bash
   git clone https://github.com/shourry/Rolelens-AI-AWS.git
   cd Rolelens-AI-AWS/backend
   sam build
   sam deploy --stack-name rolelens-ai-stack --region us-east-1 --resolve-s3 --capabilities CAPABILITY_IAM --parameter-overrides EnableBedrock=false AllowedOrigin='*' --no-confirm-changeset
   ```
4. Set `VITE_API_BASE_URL` in AWS Amplify Hosting to the printed `ApiEndpoint` and redeploy!

Thank you to the AWS Winter League 2026 organizers and community for this challenge — feedback and suggestions are welcome in the comments!

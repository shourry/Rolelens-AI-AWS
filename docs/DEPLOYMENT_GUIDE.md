# RoleLens AI — Step-by-Step AWS Deployment Guide

Follow these steps to take RoleLens AI live on AWS in ~15–20 minutes, keeping everything **Free-Tier friendly**.

---

## Step 1: Push Your Code to GitHub

1. Create a new public GitHub repository (e.g., `rolelens-ai-aws`).
2. From the project root folder, run:

```bash
git init
git add .
git commit -m "Initial commit: RoleLens AI for AWS Winter League 2026"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/rolelens-ai-aws.git
git push -u origin main
```

---

## Step 2: Deploy the Serverless Backend (Choose Option A or B)

### Option A — AWS SAM CLI (Fastest, Recommended)

1. Install **AWS CLI v2** and **AWS SAM CLI**, then run `aws configure` with your IAM user credentials and region (e.g., `us-east-1`).
2. Deploy the stack:

```bash
cd backend
sam build
sam deploy --guided
```

Suggested prompts:
- **Stack Name:** `rolelens-ai-stack`
- **AWS Region:** `us-east-1` (best Amazon Bedrock model availability)
- **Parameter BedrockModelId:** `amazon.nova-lite-v1:0`
- **Parameter EnableBedrock:** `true` (or `false` if you don't want to invoke Bedrock)
- **Parameter AllowedOrigin:** `*` (you can tighten this to your Amplify URL later!)
- **Confirm changes before deploy:** `Y`
- **Allow SAM CLI IAM role creation:** `Y`

3. At the end of deployment, **copy the `ApiEndpoint` output URL**, e.g.:
   `https://abc123xyz.execute-api.us-east-1.amazonaws.com`

### Option B — Pure AWS Console (No CLI Install Needed)

If you prefer not to install AWS CLI/SAM locally:
1. Open **AWS CloudShell** in the AWS Management Console (top bar icon `>_`, region `us-east-1`) — both `aws` and `sam` are pre-installed!
2. Clone your GitHub repo in CloudShell:
   ```bash
   git clone https://github.com/<YOUR_USERNAME>/rolelens-ai-aws.git
   cd rolelens-ai-aws/backend
   sam build
   sam deploy --guided
   ```
3. Copy the printed `ApiEndpoint` URL!

> **Tip:** Using **AWS CloudShell** avoids all local Windows installs and finishes in ~2 minutes.

---

## Step 3: Verify Your Live AWS Backend

Test the health endpoint in your browser or terminal:

```bash
curl https://<YOUR_API_ENDPOINT>/health
```

Expected JSON:
```json
{
  "status": "ok",
  "service": "RoleLens AI Serverless API",
  "region": "us-east-1",
  "dynamodbTable": true,
  "s3Bucket": true,
  "bedrockEnabled": true,
  "bedrockModelId": "amazon.nova-lite-v1:0",
  "cloudwatchLogging": true,
  "runtime": "python3.12"
}
```

---

## Step 4: (Optional) Enable Amazon Bedrock Model Access

1. In the AWS Console, open **Amazon Bedrock** in `us-east-1`.
2. Open **Model access** (or test directly in **Chat / Text playground** — newer AWS accounts auto-enable serverless Amazon Nova models!).
3. Ensure **Amazon Nova Lite** (`amazon.nova-lite-v1:0`) is accessible.
4. Once enabled, every `/analyze` and `/interview/*` call automatically upgrades to live Generative AI (`engine: "bedrock:amazon.nova-lite-v1:0"`).
   - If you don't enable Bedrock, **the app still works smoothly** via the built-in serverless heuristic engine!

---

## Step 5: Deploy the Frontend on AWS Amplify Hosting

1. Open **AWS Amplify** in the AWS Console → **Create new app** → **Host web app**.
2. Choose **GitHub**, authorize AWS Amplify, and select your `rolelens-ai-aws` repository (`main` branch).
3. Amplify automatically detects `amplify.yml` (monorepo `frontend/` app root, `dist` output).
4. Before clicking **Save and deploy**, open **Advanced settings / Environment variables** and add:
   - **Key:** `VITE_API_BASE_URL`
   - **Value:** `https://<YOUR_API_ENDPOINT>` *(no trailing slash!)*
5. Click **Save and deploy**. In ~2 minutes, Amplify gives you a live HTTPS URL:
   `https://main.<app-id>.amplifyapp.com`

---

## Step 6: Verify End-to-End Integration & Grab Screenshots for Your Article

Open your live Amplify URL and verify:
1. Top/sidebar status badge says **`AWS Live • us-east-1`** (not `Preview Mode`).
2. Upload a real `.pdf` or `.txt` resume on **Resume Analyzer** and click **Analyze & Score Resume**.
   - Check the **Amazon S3** bucket in AWS Console → confirm the uploaded file landed under `resumes/`.
   - Check the **Amazon DynamoDB** table → **Explore table items** → confirm the analysis record is saved!
   - Check **CloudWatch Logs** → `/aws/lambda/...` → confirm structured JSON logs (`resume_analyzed`).
3. Take **4–5 crisp screenshots** for your AWS Builder Center article:
   - Dashboard Overview (showing `AWS Live`)
   - Resume Analyzer result (score ring + matched/missing skills + rewrites)
   - Mock Interview Coach evaluation
   - AWS Architecture page
   - AWS Console showing DynamoDB items / CloudWatch logs / Amplify deployment!

---

## Step 7: Optional Security Hardening

After confirming everything works, you can re-deploy the backend with `AllowedOrigin` locked to your exact Amplify domain:

```bash
sam deploy --parameter-overrides AllowedOrigin="https://main.<app-id>.amplifyapp.com" BedrockModelId="amazon.nova-lite-v1:0" EnableBedrock="true"
```

---

## Cleanup (After Judging Ends)

To delete every backend resource cleanly and avoid ongoing charges:

```bash
aws cloudformation delete-stack --stack-name rolelens-ai-stack
```
*(Empty the S3 bucket first if CloudFormation reports it is non-empty, and delete the Amplify app from the Amplify Console.)*

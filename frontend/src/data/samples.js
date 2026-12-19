export const ROLE_OPTIONS = [
  'Cloud / AWS Engineer',
  'Full-Stack Developer',
  'AI / ML Engineer',
  'Backend Engineer',
  'Data Analyst',
  'Frontend Developer',
];

export const SAMPLE_RESUMES = {
  'Cloud / AWS Engineer': {
    fileName: 'aarav_aws_student_resume.txt',
    jobDescription: `We are looking for a Cloud / AWS Engineer Intern familiar with AWS Lambda, Amazon API Gateway, DynamoDB, S3, IAM least-privilege policies, CloudFormation or AWS SAM, CloudWatch observability, Docker, and CI/CD pipelines. Bonus: Terraform, SQS, EventBridge, Python, and system design fundamentals.`,
    resumeText: `Aarav Sharma
aarav.sharma@example.com | +91 98765 43210 | github.com/aaravsharma | builder.aws.com/community/@aarav

Summary
Final-year Computer Science student focused on building serverless, cost-efficient cloud web applications on AWS and React.

Skills
AWS, Lambda, API Gateway, DynamoDB, S3, CloudWatch, IAM, CloudFormation, Python, JavaScript, React, Git, Docker, REST APIs

Projects
RoleLens AI — Serverless Career Copilot (AWS Winter League 2026)
- Architected a full-stack serverless web app using React, Amazon API Gateway, AWS Lambda, DynamoDB, and private S3 presigned uploads.
- Integrated Amazon CloudWatch structured JSON logging and AWS SAM Infrastructure as Code to automate deployment in under 3 minutes.
- Reduced idle infrastructure cost by 95% compared to an always-on EC2 prototype while keeping p95 latency below 220ms.

Campus Event Hub
- Worked on building a REST backend for 800+ student registrations with automated email confirmations.
- Responsible for deploying static frontend assets to Amazon S3 and configuring CORS security rules.

Education
B.Tech in Computer Science & Engineering, Expected 2027 (CGPA 8.9/10)

Certifications
AWS Cloud Practitioner Essentials (In Progress)`,
  },
  'AI / ML Engineer': {
    fileName: 'meera_genai_resume.txt',
    jobDescription: `Seeking an AI / ML Engineer comfortable with Python, Machine Learning, Generative AI / LLMs, RAG pipelines, PyTorch, NLP, SQL, REST APIs, FastAPI, Docker, and AWS services like Amazon Bedrock and S3.`,
    resumeText: `Meera Nair
meera.nair@example.com | +91 91234 56789 | github.com/meeranair

Summary
AI/ML builder developing practical generative AI applications, semantic search pipelines, and serverless inference APIs.

Skills
Python, Machine Learning, Generative AI, NLP, Pandas, NumPy, SQL, FastAPI, REST APIs, AWS, S3, Lambda, Git

Projects
DocuSage — Semantic Study Assistant
- Built a document Q&A pipeline using embeddings and cosine retrieval across 1,200+ lecture notes, cutting lookup time by 60%.
- Worked on deploying the evaluation API with FastAPI and S3 storage for uploaded PDFs.

Sentiment Pulse Dashboard
- Trained a logistic regression and transformer baseline model achieving 87% F1 score on 50,000+ product reviews.

Education
B.Tech in Data Science & Artificial Intelligence, 2026`,
  },
  'Full-Stack Developer': {
    fileName: 'rohan_fullstack_resume.txt',
    jobDescription: `Hiring a Full-Stack Developer skilled in TypeScript, JavaScript, React, Next.js, Node.js, REST APIs, SQL/PostgreSQL, Tailwind CSS, Testing (Jest/Vitest), Git, and cloud deployment on AWS.`,
    resumeText: `Rohan Kulkarni
rohan.k@example.com | +91 99887 76655 | github.com/rohankulkarni

Summary
Product-minded Full-Stack Developer passionate about fast, accessible React interfaces and scalable APIs.

Skills
JavaScript, React, Node.js, REST APIs, SQL, HTML/CSS, Tailwind CSS, Git, MongoDB, AWS

Projects
TaskFlow Kanban Board
- Developed a real-time team board with React, Node.js, and PostgreSQL supporting 200+ active student teams.
- Helped with improving bundle load time by 42% using code splitting and lazy routes.

ExpenseSplit Web App
- Built expense settlement logic and responsive mobile UI with Tailwind CSS and REST APIs.

Education
B.E. in Information Technology, 2026`,
  },
};

export const INITIAL_HISTORY = [
  {
    id: 'seed-1',
    type: 'analysis',
    createdAt: '2026-12-18T14:20:00Z',
    fileName: 'aarav_draft_v1.pdf',
    targetRole: 'Cloud / AWS Engineer',
    overallScore: 62,
    verdict: 'Promising — Close Skill Gaps',
    summary: 'Initial draft matched core AWS compute skills but lacked quantified metrics and IaC references.',
    scores: { keywordMatch: 60, impactMetrics: 46, atsReadability: 84, roleDepth: 58 },
    matchedSkills: ['AWS', 'Lambda', 'S3', 'Python', 'React'],
    bonusMatchedSkills: ['Git'],
    missingSkills: ['IAM', 'CloudFormation', 'DynamoDB', 'CloudWatch', 'Docker'],
    allDetectedSkills: ['AWS', 'Lambda', 'S3', 'Python', 'React', 'Git'],
    sections: { Summary: true, Experience: false, Projects: true, Skills: true, Education: true, Certifications: false },
    contacts: { email: true, phone: true, github_or_portfolio: true },
    metricsCount: 1,
    actionVerbsCount: 4,
    wordCount: 215,
    strengths: ['Strong foundational AWS serverless project.', 'Clear GitHub portfolio link included.'],
    improvements: ['Add IAM, CloudFormation/SAM, and DynamoDB experience.', 'Quantify latency and cost savings.'],
    rewrites: [],
    nextSteps: ['Add Infrastructure as Code using AWS SAM.'],
    engine: 'serverless-heuristic',
    persisted: 'local-preview',
  },
  {
    id: 'seed-2',
    type: 'analysis',
    createdAt: '2026-12-19T09:10:00Z',
    fileName: 'aarav_aws_student_resume.txt',
    targetRole: 'Cloud / AWS Engineer',
    overallScore: 84,
    verdict: 'Strong Match',
    summary: 'Upgraded draft matches 9/10 core Cloud/AWS skills with strong metrics, SAM IaC, and CloudWatch observability.',
    scores: { keywordMatch: 89, impactMetrics: 78, atsReadability: 92, roleDepth: 81 },
    matchedSkills: ['AWS', 'Lambda', 'API Gateway', 'DynamoDB', 'S3', 'IAM', 'CloudFormation', 'CloudWatch', 'Docker'],
    bonusMatchedSkills: ['Python', 'Security'],
    missingSkills: ['CI/CD'],
    allDetectedSkills: ['AWS', 'Lambda', 'API Gateway', 'DynamoDB', 'S3', 'IAM', 'CloudFormation', 'CloudWatch', 'Docker', 'Python', 'React'],
    sections: { Summary: true, Experience: false, Projects: true, Skills: true, Education: true, Certifications: true },
    contacts: { email: true, phone: true, github_or_portfolio: true },
    metricsCount: 4,
    actionVerbsCount: 8,
    wordCount: 280,
    strengths: ['Covers 9/10 core AWS skills.', 'Strong cost & latency metrics (95% savings, <220ms p95).'],
    improvements: ['Add a GitHub Actions or Amplify CI/CD pipeline bullet.'],
    rewrites: [],
    nextSteps: ['Practice architecture trade-off questions in Mock Interview Coach.'],
    engine: 'serverless-heuristic',
    persisted: 'local-preview',
  },
];

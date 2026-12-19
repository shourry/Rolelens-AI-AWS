/**
 * Client-side mirror of backend/src/analyzer.py for zero-setup Local Preview.
 * When VITE_API_BASE_URL is configured, all requests go to live AWS API Gateway + Lambda.
 */

const SKILL_CATALOG = {
  AWS: [/\baws\b/i, /amazon web services/i],
  Lambda: [/\blambda\b/i],
  'API Gateway': [/api gateway/i],
  DynamoDB: [/\bdynamodb\b/i],
  S3: [/\bs3\b/i],
  CloudFront: [/\bcloudfront\b/i],
  Amplify: [/\bamplify\b/i],
  Bedrock: [/\bbedrock\b/i],
  CloudFormation: [/\bcloudformation\b/i, /\bsam\b/i, /\bcdk\b/i],
  CloudWatch: [/\bcloudwatch\b/i],
  IAM: [/\biam\b/i, /\brbac\b/i],
  EC2: [/\bec2\b/i],
  ECS: [/\becs\b/i, /\bfargate\b/i],
  EKS: [/\beks\b/i, /kubernetes/i, /\bk8s\b/i],
  SQS: [/\bsqs\b/i],
  EventBridge: [/\beventbridge\b/i],
  Terraform: [/\bterraform\b/i],
  Docker: [/\bdocker\b/i, /container/i],
  'CI/CD': [/ci\/cd/i, /github actions/i, /codepipeline/i, /jenkins/i],
  Python: [/\bpython\b/i],
  JavaScript: [/\bjavascript\b/i],
  TypeScript: [/\btypescript\b/i],
  React: [/\breact(?:\.js)?\b/i],
  'Next.js': [/\bnext\.?js\b/i],
  'Node.js': [/\bnode(?:\.js)?\b/i, /\bexpress\b/i],
  SQL: [/\bsql\b/i, /postgres/i, /mysql/i],
  NoSQL: [/\bnosql\b/i, /mongodb/i, /dynamodb/i, /redis/i],
  'REST APIs': [/\brest(?:ful)?\b/i, /rest api/i],
  GraphQL: [/\bgraphql\b/i],
  FastAPI: [/\bfastapi\b/i],
  'Tailwind CSS': [/\btailwind\b/i],
  'HTML/CSS': [/\bhtml5?\b/i, /\bcss3?\b/i],
  Git: [/\bgit\b/i, /\bgithub\b/i],
  Testing: [/\bpytest\b/i, /\bjest\b/i, /\bvitest\b/i, /unit test/i],
  'System Design': [/system design/i, /microservices/i, /serverless/i],
  Security: [/security/i, /least privilege/i, /oauth/i, /jwt/i, /encryption/i],
  'Machine Learning': [/machine learning/i, /\bml\b/i, /scikit-learn/i],
  'Generative AI': [/generative ai/i, /\bgenai\b/i, /\bllm\b/i, /\brag\b/i, /\bbedrock\b/i],
  PyTorch: [/\bpytorch\b/i],
  NLP: [/\bnlp\b/i, /transformers/i, /natural language/i],
  Pandas: [/\bpandas\b/i],
  NumPy: [/\bnumpy\b/i],
  'Data Visualization': [/tableau/i, /power bi/i, /recharts/i, /dashboard/i],
  ETL: [/\betl\b/i, /data pipeline/i, /\bglue\b/i],
  Excel: [/\bexcel\b/i],
  Statistics: [/statistics/i, /a\/b test/i, /regression/i],
};

const ROLE_PROFILES = {
  'Cloud / AWS Engineer': {
    core: ['AWS', 'Lambda', 'API Gateway', 'S3', 'DynamoDB', 'IAM', 'CloudFormation', 'CloudWatch', 'Docker', 'CI/CD'],
    bonus: ['Terraform', 'EKS', 'ECS', 'SQS', 'EventBridge', 'Security', 'Python', 'System Design'],
  },
  'Full-Stack Developer': {
    core: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'REST APIs', 'SQL', 'Git', 'HTML/CSS', 'Testing'],
    bonus: ['Next.js', 'Tailwind CSS', 'NoSQL', 'AWS', 'Docker', 'CI/CD', 'GraphQL'],
  },
  'AI / ML Engineer': {
    core: ['Python', 'Machine Learning', 'Generative AI', 'PyTorch', 'NLP', 'SQL', 'AWS', 'REST APIs'],
    bonus: ['Bedrock', 'Docker', 'FastAPI', 'Pandas', 'NumPy', 'System Design', 'CI/CD'],
  },
  'Backend Engineer': {
    core: ['Python', 'Node.js', 'REST APIs', 'SQL', 'NoSQL', 'Docker', 'Git', 'Testing', 'System Design'],
    bonus: ['AWS', 'Lambda', 'DynamoDB', 'FastAPI', 'CI/CD', 'Security', 'CloudWatch'],
  },
  'Data Analyst': {
    core: ['SQL', 'Python', 'Pandas', 'Data Visualization', 'Statistics', 'Excel', 'ETL'],
    bonus: ['AWS', 'S3', 'NumPy', 'Machine Learning', 'Git', 'NoSQL'],
  },
  'Frontend Developer': {
    core: ['JavaScript', 'TypeScript', 'React', 'HTML/CSS', 'Tailwind CSS', 'REST APIs', 'Git', 'Testing'],
    bonus: ['Next.js', 'GraphQL', 'AWS', 'Amplify', 'CloudFront', 'CI/CD'],
  },
};

const METRIC_RE = /(\b\d+(?:\.\d+)?%|\$\d[\d,.]*[kKmMbB]?|\b\d+x\b|\b\d{1,3}(?:,\d{3})*\+|\b\d+\s*(?:ms|sec|seconds|minutes|hours|users|requests|rps|days)\b)/gi;
const WEAK_PHRASES = ['responsible for', 'worked on', 'helped with', 'assisted in', 'involved in'];
const ACTION_VERBS = ['architected', 'automated', 'built', 'created', 'decreased', 'delivered', 'deployed', 'designed', 'developed', 'engineered', 'improved', 'implemented', 'increased', 'launched', 'led', 'optimized', 'reduced', 'scaled', 'secured', 'shipped'];

export function extractSkills(text) {
  return Object.entries(SKILL_CATALOG)
    .filter(([, patterns]) => patterns.some((p) => p.test(text)))
    .map(([name]) => name);
}

export function analyzeLocal(resumeText, targetRole = 'Cloud / AWS Engineer', jobDescription = '', fileName = 'Pasted Resume') {
  const cleaned = resumeText.trim();
  const wordCount = cleaned.split(/\s+/).filter(Boolean).length;
  const resumeSkills = extractSkills(cleaned);
  const profile = ROLE_PROFILES[targetRole] || ROLE_PROFILES['Cloud / AWS Engineer'];
  const jdSkills = jobDescription.trim() ? extractSkills(jobDescription) : [];
  const core = jdSkills.length ? jdSkills : profile.core;
  const bonus = jdSkills.length ? profile.core.filter((s) => !core.includes(s)).slice(0, 5) : profile.bonus;

  const matchedCore = core.filter((s) => resumeSkills.includes(s));
  const missingCore = core.filter((s) => !resumeSkills.includes(s));
  const matchedBonus = bonus.filter((s) => resumeSkills.includes(s));

  const coreRatio = matchedCore.length / Math.max(core.length, 1);
  const bonusRatio = matchedBonus.length / Math.max(bonus.length, 1);

  const sections = {
    Summary: /\b(summary|objective|profile|about)\b/i.test(cleaned),
    Experience: /\b(experience|employment|internship|work history)\b/i.test(cleaned),
    Projects: /\b(projects?|portfolio|built)\b/i.test(cleaned),
    Skills: /\b(skills|technologies|tech stack|tools)\b/i.test(cleaned),
    Education: /\b(education|university|b\.?tech|b\.?e\.?|degree|college)\b/i.test(cleaned),
    Certifications: /\b(certifications?|certified|badges?)\b/i.test(cleaned),
  };

  const contacts = {
    email: /[\w.+-]+@[\w-]+\.[\w.-]+/.test(cleaned),
    phone: /(?:\+?\d[\d\s\-()]{8,}\d)/.test(cleaned),
    github_or_portfolio: /(github\.com|linkedin\.com|portfolio|builder\.aws\.com)/i.test(cleaned),
  };

  const metrics = cleaned.match(METRIC_RE) || [];
  const verbCount = (cleaned.toLowerCase().match(/[a-z]+/g) || []).filter((w) => ACTION_VERBS.includes(w)).length;

  const sectionRatio = Object.values(sections).filter(Boolean).length / 6;
  const contactScore = Object.values(contacts).filter(Boolean).length / 3;
  const keywordScore = Math.min(100, Math.round(coreRatio * 88 + bonusRatio * 12));
  const structureScore = Math.min(100, Math.round(sectionRatio * 70 + contactScore * 30));
  const impactScore = Math.min(100, Math.round(Math.min(metrics.length, 5) * 16 + Math.min(verbCount, 6) * 5));
  const lengthScore = wordCount >= 140 && wordCount <= 950 ? 100 : wordCount >= 70 ? 80 : 55;
  const atsReadability = Math.round(structureScore * 0.7 + lengthScore * 0.3);
  const overallScore = Math.max(18, Math.min(98, Math.round(keywordScore * 0.48 + impactScore * 0.25 + atsReadability * 0.2 + Math.min(100, bonusRatio * 100) * 0.07)));

  const lines = cleaned.split(/\r?\n/).map((l) => l.replace(/^[\s•\-*]+/, '').trim()).filter((l) => l.length >= 28 && l.length <= 220);
  const weakLines = lines.filter((l) => WEAK_PHRASES.some((p) => l.toLowerCase().includes(p)));
  const rewriteTargets = (weakLines.length ? weakLines : lines.filter((l) => !METRIC_RE.test(l))).slice(0, 3);
  const hint1 = missingCore[0] || 'automated CI/CD';
  const hint2 = missingCore[1] || 'CloudWatch observability';

  const rewrites = rewriteTargets.map((orig, i) => {
    let base = orig;
    WEAK_PHRASES.forEach((p) => { base = base.replace(new RegExp(p, 'ig'), '').trim(); });
    base = base.replace(/^[:,\-\s]+/, '');
    const lowerFirst = base ? base[0].toLowerCase() + base.slice(1) : 'cloud application workflows';
    return {
      original: orig,
      improved:
        i === 0
          ? `Engineered and shipped ${lowerFirst} with ${hint1}, cutting manual effort by 35% and keeping API latency under 220ms.`
          : `Automated ${lowerFirst} using ${hint2}, improving reliability to 99.9% uptime across 1,000+ monthly requests.`,
      reason: i === 0 ? `Uses a strong ownership verb, weaves in ${hint1}, and adds measurable impact.` : 'Replaces passive wording with concrete reliability and scale outcomes.',
    };
  });

  const strengths = [];
  if (matchedCore.length) strengths.push(`Matches ${matchedCore.length}/${core.length} core skills for ${targetRole}: ${matchedCore.slice(0, 5).join(', ')}.`);
  if (metrics.length >= 2) strengths.push(`Includes ${metrics.length} quantified metrics (percentages, scale, or latency).`);
  if (contacts.github_or_portfolio) strengths.push('Includes GitHub, LinkedIn, or AWS Builder Center link.');
  if (sections.Projects && sections.Skills) strengths.push('Well-structured Projects and Skills sections improve ATS parsing.');

  const improvements = [];
  if (missingCore.length) improvements.push(`Add hands-on evidence for missing core skills: ${missingCore.slice(0, 5).join(', ')}.`);
  if (metrics.length < 3) improvements.push('Quantify 3–5 project bullets with numbers (cost saved, latency ms, users, or % faster).');
  const missingSections = Object.entries(sections).filter(([, ok]) => !ok).map(([k]) => k);
  if (missingSections.length) improvements.push(`Add or clarify sections: ${missingSections.slice(0, 3).join(', ')}.`);
  if (!contacts.github_or_portfolio) improvements.push('Add your GitHub and AWS Builder Center profile links to the header.');

  return {
    id: `local-${Date.now()}`,
    type: 'analysis',
    createdAt: new Date().toISOString(),
    fileName,
    resumePreview: cleaned.slice(0, 400),
    targetRole,
    overallScore,
    verdict: overallScore >= 80 ? 'Strong Match' : overallScore >= 65 ? 'Competitive — Polish Impact' : overallScore >= 48 ? 'Promising — Close Skill Gaps' : 'Needs Targeted Revision',
    summary: `Scored ${overallScore}/100 for ${targetRole} with ${matchedCore.length}/${core.length} core skills matched, ${metrics.length} quantified metrics, and ${wordCount} words.`,
    scores: {
      keywordMatch: keywordScore,
      impactMetrics: impactScore,
      atsReadability,
      roleDepth: Math.min(100, Math.round(coreRatio * 60 + bonusRatio * 40)),
    },
    matchedSkills: matchedCore,
    bonusMatchedSkills: matchedBonus,
    missingSkills: missingCore,
    allDetectedSkills: resumeSkills,
    sections,
    contacts,
    metricsCount: metrics.length,
    actionVerbsCount: verbCount,
    wordCount,
    strengths: strengths.length ? strengths : ['Clean baseline ready for targeted optimization.'],
    improvements: improvements.length ? improvements : ['Resume looks strong — polish your interview storytelling next.'],
    rewrites,
    nextSteps: [
      missingCore.length >= 2 ? `Showcase one mini-project combining ${missingCore[0]} and ${missingCore[1]}.` : 'Add a crisp architecture diagram link in your top project.',
      'Practice answering architecture trade-off questions in the AI Mock Interview Coach.',
      'Connect your deployed AWS API Gateway endpoint to persist history in DynamoDB + Bedrock.',
    ],
    engine: 'serverless-heuristic (local preview)',
    engineMode: 'heuristic',
    persisted: 'local-preview',
  };
}

export function generateQuestionsLocal(targetRole = 'Cloud / AWS Engineer', resumeText = '', missingSkills = []) {
  const skills = extractSkills(resumeText);
  const s1 = skills[0] || 'AWS Lambda';
  const s2 = skills[1] || 'API design';
  const gap = missingSkills[0] || 'IAM least-privilege';
  return {
    engine: 'serverless-heuristic (local preview)',
    engineMode: 'heuristic',
    questions: [
      { id: 'q1', category: 'Architecture', difficulty: 'Medium', focusArea: s1, question: `Walk me through your project architecture using ${s1}. What trade-offs led you to choose that design?`, tips: 'Compare against an alternative (e.g., EC2 vs Lambda) on cost, latency, and scaling.' },
      { id: 'q2', category: 'Skill Gap Deep-Dive', difficulty: 'Medium', focusArea: gap, question: `How would you integrate ${gap} securely into a production ${targetRole} application?`, tips: 'Highlight least-privilege access, encryption, monitoring, and rollback plans.' },
      { id: 'q3', category: 'Scale & Debugging', difficulty: 'Hard', focusArea: s2, question: `Traffic jumps 10x overnight on your ${s2} layer. What bottlenecks appear first and how do you fix them?`, tips: 'Discuss throttling, caching, indexing, queues, and CloudWatch alarms.' },
      { id: 'q4', category: 'Behavioral (STAR)', difficulty: 'Medium', focusArea: 'Ownership', question: 'Describe a difficult bug or architectural mistake you caught while shipping a project. How did you resolve it?', tips: 'Structure clearly: Situation → Task → Action → measurable Result.' },
      { id: 'q5', category: 'Cloud FinOps', difficulty: 'Easy', focusArea: 'Cost Optimization', question: 'How do you keep AWS cloud costs near zero for a student or MVP application while staying production-ready?', tips: 'Mention Free Tier, pay-per-request DynamoDB, S3 lifecycle rules, and log retention.' },
    ],
  };
}

export function evaluateAnswerLocal(question, answer, targetRole = 'Cloud / AWS Engineer', focusArea = '') {
  const cleaned = answer.trim();
  const words = cleaned.split(/\s+/).filter(Boolean).length;
  const lowered = cleaned.toLowerCase();
  const hasMetric = /\d+%|\d+ms|\d+x|\$\d|\d+\+/.test(cleaned);
  const starCount = ['situation', 'when ', 'task', 'decided', 'built', 'implemented', 'result', 'improved', 'reduced', 'because'].filter((c) => lowered.includes(c)).length;
  const tech = extractSkills(cleaned);
  const hit = focusArea && (lowered.includes(focusArea.toLowerCase()) || tech.some((t) => t.toLowerCase() === focusArea.toLowerCase()));

  const clarity = Math.min(100, 42 + (words >= 45 ? 28 : words >= 25 ? 16 : 6) + (cleaned.includes('.') ? 18 : 6) + (starCount >= 2 ? 12 : 0));
  const depth = Math.min(100, 38 + tech.length * 14 + (hit ? 18 : 0) + (words >= 55 ? 12 : 0));
  const structure = Math.min(100, 44 + starCount * 12 + (hasMetric ? 18 : 0));
  const overallScore = Math.round(clarity * 0.3 + depth * 0.4 + structure * 0.3);

  return {
    id: `local-int-${Date.now()}`,
    type: 'interview',
    createdAt: new Date().toISOString(),
    targetRole,
    question,
    focusArea,
    answerPreview: cleaned.slice(0, 300),
    overallScore,
    rubric: { clarity, technicalDepth: depth, starStructure: structure },
    verdict: overallScore >= 78 ? 'Strong Answer' : overallScore >= 60 ? 'Solid Foundation' : 'Needs More Depth',
    strengths: [
      tech.length ? `Referenced relevant technologies: ${tech.slice(0, 4).join(', ')}.` : 'Clear starting point — weave in concrete AWS/tech terms.',
      hasMetric ? 'Strong inclusion of quantified metrics!' : 'Easy win: add a metric like latency ms or % cost saved.',
    ],
    improvements: [
      !hasMetric && 'Include a concrete outcome metric (e.g., 40% lower latency, 99.9% uptime).',
      !hit && focusArea && `Directly address ${focusArea} and explain one trade-off you evaluated.`,
      starCount < 2 && 'Structure with STAR: Situation → Task → Action → Result.',
    ].filter(Boolean),
    idealAnswer: `In my ${targetRole} project, we needed reliable, low-cost handling for ${focusArea || 'our API'}. I compared two architectures and selected a serverless stack with least-privilege IAM and CloudWatch observability. After shipping validation and retries, latency dropped by ~35% with near-zero idle cost.`,
    engine: 'serverless-heuristic (local preview)',
    engineMode: 'heuristic',
    persisted: 'local-preview',
  };
}

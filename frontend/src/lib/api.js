import { INITIAL_HISTORY } from '../data/samples';
import { analyzeLocal, evaluateAnswerLocal, generateQuestionsLocal } from './localEngine';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const STORAGE_KEY_ANALYSES = 'rolelens_analyses_v1';
const STORAGE_KEY_INTERVIEWS = 'rolelens_interviews_v1';
const WORKSPACE_KEY = 'rolelens_workspace_id';

export function getWorkspaceId() {
  let id = localStorage.getItem(WORKSPACE_KEY);
  if (!id) {
    id = `builder-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(WORKSPACE_KEY, id);
  }
  return id;
}

export function isLiveAwsConfigured() {
  return Boolean(API_BASE);
}

export function getApiBaseUrl() {
  return API_BASE;
}

function headers() {
  return {
    'Content-Type': 'application/json',
    'X-Workspace-Id': getWorkspaceId(),
  };
}

function loadLocal(key, fallback = []) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveLocal(key, items) {
  localStorage.setItem(key, JSON.stringify(items.slice(0, 40)));
}

export async function checkHealth() {
  if (!API_BASE) {
    return {
      mode: 'local',
      status: 'local-preview',
      service: 'Local Preview Engine (set VITE_API_BASE_URL to connect live AWS)',
      region: 'local-browser',
      dynamodbTable: false,
      s3Bucket: false,
      bedrockEnabled: false,
      bedrockModelId: 'amazon.nova-lite-v1:0',
      cloudwatchLogging: false,
      runtime: 'browser-js',
    };
  }
  try {
    const res = await fetch(`${API_BASE}/health`, { headers: headers() });
    if (!res.ok) throw new Error(`Health HTTP ${res.status}`);
    const data = await res.json();
    return { ...data, mode: 'live-aws' };
  } catch (err) {
    return {
      mode: 'unreachable',
      status: 'error',
      error: err.message,
      service: 'AWS API Gateway Unreachable',
    };
  }
}

export async function uploadResumeToS3(file) {
  if (!API_BASE || !file) return null;
  try {
    const res = await fetch(`${API_BASE}/upload-url`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        filename: file.name,
        contentType: file.type || 'text/plain',
      }),
    });
    if (!res.ok) return null;
    const { uploadUrl, s3Key } = await res.json();
    const putRes = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type || 'text/plain' },
      body: file,
    });
    return putRes.ok ? s3Key : null;
  } catch {
    return null;
  }
}

export async function analyzeResume({ resumeText, targetRole, jobDescription, fileName, s3Key }) {
  if (API_BASE) {
    const res = await fetch(`${API_BASE}/analyze`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ resumeText, targetRole, jobDescription, fileName, s3Key }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `API Error ${res.status}`);
    return data;
  }

  await new Promise((r) => setTimeout(r, 420));
  const result = analyzeLocal(resumeText, targetRole, jobDescription, fileName);
  const existing = loadLocal(STORAGE_KEY_ANALYSES, INITIAL_HISTORY);
  saveLocal(STORAGE_KEY_ANALYSES, [result, ...existing]);
  return result;
}

export async function listAnalyses() {
  if (API_BASE) {
    const res = await fetch(`${API_BASE}/analyses`, { headers: headers() });
    if (!res.ok) throw new Error(`Failed to fetch analyses (${res.status})`);
    const data = await res.json();
    return data.items || [];
  }
  return loadLocal(STORAGE_KEY_ANALYSES, INITIAL_HISTORY);
}

export async function deleteAnalysis(id) {
  if (API_BASE) {
    const res = await fetch(`${API_BASE}/analyses/${id}`, {
      method: 'DELETE',
      headers: headers(),
    });
    if (!res.ok) throw new Error(`Failed to delete (${res.status})`);
    return true;
  }
  const existing = loadLocal(STORAGE_KEY_ANALYSES, INITIAL_HISTORY);
  saveLocal(STORAGE_KEY_ANALYSES, existing.filter((x) => x.id !== id));
  return true;
}

export async function generateInterviewQuestions({ targetRole, resumeText, missingSkills }) {
  if (API_BASE) {
    const res = await fetch(`${API_BASE}/interview/generate`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ targetRole, resumeText, missingSkills, count: 5 }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `API Error ${res.status}`);
    return data;
  }
  await new Promise((r) => setTimeout(r, 320));
  return generateQuestionsLocal(targetRole, resumeText, missingSkills);
}

export async function evaluateInterviewAnswer({ question, answer, targetRole, focusArea }) {
  if (API_BASE) {
    const res = await fetch(`${API_BASE}/interview/evaluate`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ question, answer, targetRole, focusArea }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `API Error ${res.status}`);
    return data;
  }
  await new Promise((r) => setTimeout(r, 350));
  const result = evaluateAnswerLocal(question, answer, targetRole, focusArea);
  const existing = loadLocal(STORAGE_KEY_INTERVIEWS, []);
  saveLocal(STORAGE_KEY_INTERVIEWS, [result, ...existing]);
  return result;
}

export async function listInterviews() {
  if (API_BASE) {
    const res = await fetch(`${API_BASE}/interviews`, { headers: headers() });
    if (!res.ok) return [];
    const data = await res.json();
    return data.items || [];
  }
  return loadLocal(STORAGE_KEY_INTERVIEWS, []);
}

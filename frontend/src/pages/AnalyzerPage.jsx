import { useState, useRef } from 'react';
import {
  UploadCloud,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Download,
  ArrowRight,
  MessageSquareCode,
  FileText,
  Wand2,
} from 'lucide-react';
import { ROLE_OPTIONS, SAMPLE_RESUMES } from '../data/samples';
import { extractTextFromFile } from '../lib/pdfParser';
import { analyzeResume, uploadResumeToS3 } from '../lib/api';
import { ScoreRing } from '../components/ScoreRing';
import { SkillBadge } from '../components/SkillBadge';

export function AnalyzerPage({ initialResult, onAnalyzed, onPracticeInterview }) {
  const fileRef = useRef(null);
  const [targetRole, setTargetRole] = useState(initialResult?.targetRole || 'Cloud / AWS Engineer');
  const [resumeText, setResumeText] = useState(SAMPLE_RESUMES['Cloud / AWS Engineer'].resumeText);
  const [jobDescription, setJobDescription] = useState(SAMPLE_RESUMES['Cloud / AWS Engineer'].jobDescription);
  const [fileName, setFileName] = useState(SAMPLE_RESUMES['Cloud / AWS Engineer'].fileName);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [result, setResult] = useState(initialResult || null);
  const [loading, setLoading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [error, setError] = useState('');

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploadStatus('Extracting text locally…');
    try {
      const text = await extractTextFromFile(file);
      setResumeText(text);
      setFileName(file.name);
      setUploadedFile(file);
      setUploadStatus(`Loaded ${file.name} (${text.split(/\s+/).length} words)`);
    } catch (err) {
      setError(err.message);
      setUploadStatus('');
    }
  }

  function loadSample(role) {
    const sample = SAMPLE_RESUMES[role] || SAMPLE_RESUMES['Cloud / AWS Engineer'];
    setTargetRole(role);
    setResumeText(sample.resumeText);
    setJobDescription(sample.jobDescription);
    setFileName(sample.fileName);
    setUploadedFile(null);
    setUploadStatus(`Loaded sample resume for ${role}`);
    setError('');
  }

  async function handleAnalyze(e) {
    e.preventDefault();
    setError('');
    if (resumeText.trim().length < 40) {
      setError('Please upload a resume file or paste at least 40 characters.');
      return;
    }
    setLoading(true);
    try {
      let s3Key = '';
      if (uploadedFile) {
        setUploadStatus('Uploading original file to Amazon S3 (presigned URL)…');
        s3Key = (await uploadResumeToS3(uploadedFile)) || '';
      }
      const data = await analyzeResume({
        resumeText,
        targetRole,
        jobDescription,
        fileName,
        s3Key,
      });
      setResult(data);
      onAnalyzed?.(data, resumeText);
      setUploadStatus(s3Key ? `Saved to S3 (${s3Key.split('/').pop()})` : '');
    } catch (err) {
      setError(err.message || 'Analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function exportMarkdownReport() {
    if (!result) return;
    const md = [
      `# RoleLens AI Report — ${result.fileName}`,
      `- **Target Role:** ${result.targetRole}`,
      `- **Overall ATS Score:** ${result.overallScore}/100 (${result.verdict})`,
      `- **Engine:** ${result.engine}`,
      '',
      `## Summary`,
      result.summary,
      '',
      `## Matched Skills`,
      (result.matchedSkills || []).join(', ') || 'None',
      '',
      `## Missing Skills`,
      (result.missingSkills || []).join(', ') || 'None',
      '',
      `## Strengths`,
      ...(result.strengths || []).map((s) => `- ${s}`),
      '',
      `## Improvements`,
      ...(result.improvements || []).map((s) => `- ${s}`),
    ].join('\n');
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rolelens-report-${result.targetRole.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-white">Resume & JD Analyzer</h2>
          <p className="text-sm text-slate-400">
            Upload a `.pdf`, `.txt`, or `.md` resume (archived via S3 presigned URLs in live AWS mode) or paste text below.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.keys(SAMPLE_RESUMES).map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => loadSample(role)}
              className="rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-amber-400/50 hover:text-white"
            >
              Sample: {role.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Input Form */}
        <form onSubmit={handleAnalyze} className="glass-card space-y-4 rounded-2xl p-5 xl:col-span-5">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Target Role</label>
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
            >
              {ROLE_OPTIONS.map((role) => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Upload Resume File</label>
            <div
              onClick={() => fileRef.current?.click()}
              className="mt-1.5 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-700 bg-slate-900/50 px-4 py-3.5 transition hover:border-amber-400/60 hover:bg-slate-900"
            >
              <UploadCloud className="h-5 w-5 shrink-0 text-amber-400" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-200">{fileName || 'Click to choose PDF, TXT, or MD'}</p>
                <p className="text-xs text-slate-400">{uploadStatus || 'Parsed locally • optionally stored in private S3 bucket'}</p>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.txt,.md"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Resume Content</label>
            <textarea
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              rows={9}
              placeholder="Paste your resume text here…"
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900/90 p-3.5 font-mono text-xs leading-relaxed text-slate-200 outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Job Description <span className="font-normal text-slate-500">(optional, boosts matching)</span>
            </label>
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              rows={4}
              placeholder="Paste a target job description to detect exact missing keywords…"
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900/90 p-3.5 text-xs leading-relaxed text-slate-200 outline-none focus:border-sky-400"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-orange-500/20 transition hover:brightness-110 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {loading ? 'Analyzing on serverless engine…' : 'Analyze & Score Resume'}
          </button>
        </form>

        {/* Results Panel */}
        <div className="space-y-5 xl:col-span-7">
          {!result ? (
            <div className="glass-card flex h-full min-h-[420px] flex-col items-center justify-center rounded-2xl p-10 text-center">
              <FileText className="h-12 w-12 text-slate-600" />
              <h3 className="mt-4 text-lg font-bold text-white">Ready to evaluate your resume</h3>
              <p className="mt-2 max-w-md text-sm text-slate-400">
                Click <span className="font-semibold text-amber-300">Analyze & Score Resume</span> to inspect your ATS score,
                skill gaps, section checklist, and rewritten impact bullets.
              </p>
            </div>
          ) : (
            <>
              {/* Score Overview */}
              <div className="glass-card rounded-2xl p-6">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                  <ScoreRing score={result.overallScore} />
                  <div className="flex-1 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                          {result.verdict}
                        </span>
                        <h3 className="mt-2 text-lg font-bold text-white">{result.targetRole}</h3>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={exportMarkdownReport}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Export .md
                        </button>
                        <button
                          onClick={() => onPracticeInterview?.(result, resumeText)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/25"
                        >
                          <MessageSquareCode className="h-3.5 w-3.5" />
                          Practice Interview
                        </button>
                      </div>
                    </div>
                    <p className="text-sm leading-relaxed text-slate-300">{result.summary}</p>
                    <p className="font-mono text-[11px] text-slate-400">
                      Engine: {result.engine} • Storage: {result.persisted} • Metrics found: {result.metricsCount} • Words: {result.wordCount}
                    </p>
                  </div>
                </div>

                {/* Sub-score bars */}
                <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    ['Keyword Match', result.scores?.keywordMatch],
                    ['Impact Metrics', result.scores?.impactMetrics],
                    ['ATS Readability', result.scores?.atsReadability],
                    ['Role Depth', result.scores?.roleDepth],
                  ].map(([label, val]) => (
                    <div key={label} className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">{label}</span>
                        <span className="font-bold text-white">{val ?? 0}%</span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 to-sky-400 transition-all duration-700"
                          style={{ width: `${Math.min(100, val || 0)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Skills Breakdown */}
              <div className="glass-card grid gap-5 rounded-2xl p-6 md:grid-cols-2">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                    Matched Core Skills ({(result.matchedSkills || []).length})
                  </h4>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(result.matchedSkills || []).length ? (
                      result.matchedSkills.map((s) => <SkillBadge key={s} variant="matched" label={s} />)
                    ) : (
                      <span className="text-xs text-slate-400">No core skills detected yet.</span>
                    )}
                  </div>
                  {(result.bonusMatchedSkills || []).length > 0 && (
                    <>
                      <h5 className="mt-4 text-xs font-semibold uppercase tracking-wider text-sky-400">Bonus Skills</h5>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {result.bonusMatchedSkills.map((s) => <SkillBadge key={s} variant="bonus" label={s} />)}
                      </div>
                    </>
                  )}
                </div>

                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-rose-400">
                    Missing / Recommended ({(result.missingSkills || []).length})
                  </h4>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(result.missingSkills || []).length ? (
                      result.missingSkills.map((s) => <SkillBadge key={s} variant="missing" label={s} />)
                    ) : (
                      <span className="text-xs text-emerald-300">All core role skills covered!</span>
                    )}
                  </div>
                  <h5 className="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-400">Section Checklist</h5>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {Object.entries(result.sections || {}).map(([name, ok]) => (
                      <span
                        key={name}
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${
                          ok ? 'bg-emerald-500/10 text-emerald-300' : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Strengths & Improvements */}
              <div className="grid gap-5 md:grid-cols-2">
                <div className="glass-card rounded-2xl p-5">
                  <h4 className="text-sm font-bold text-emerald-300">What’s Working Well</h4>
                  <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
                    {(result.strengths || []).map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="glass-card rounded-2xl p-5">
                  <h4 className="text-sm font-bold text-amber-300">High-Impact Improvements</h4>
                  <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
                    {(result.improvements || []).map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Bullet Rewrites */}
              {(result.rewrites || []).length > 0 && (
                <div className="glass-card rounded-2xl p-6">
                  <div className="flex items-center gap-2">
                    <Wand2 className="h-4 w-4 text-purple-400" />
                    <h4 className="text-sm font-bold text-white">Suggested Bullet Rewrites</h4>
                  </div>
                  <div className="mt-4 space-y-4">
                    {result.rewrites.map((rw, idx) => (
                      <div key={idx} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                        <p className="text-xs text-slate-400 line-through">{rw.original}</p>
                        <p className="mt-2 text-sm font-medium text-emerald-300">{rw.improved}</p>
                        <p className="mt-1.5 text-[11px] text-slate-400">Why: {rw.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

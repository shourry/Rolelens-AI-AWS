import { useState } from 'react';
import {
  Sparkles,
  Send,
  Lightbulb,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { ROLE_OPTIONS } from '../data/samples';
import { evaluateInterviewAnswer, generateInterviewQuestions } from '../lib/api';
import { ScoreRing } from '../components/ScoreRing';

export function InterviewPage({ activeRole, activeResumeText, activeMissingSkills, onInterviewScored }) {
  const [role, setRole] = useState(activeRole || 'Cloud / AWS Engineer');
  const [questions, setQuestions] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [evaluation, setEvaluation] = useState(null);
  const [engineLabel, setEngineLabel] = useState('');
  const [generating, setGenerating] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState('');

  const currentQuestion = questions[selectedIdx];

  async function handleGenerate() {
    setError('');
    setGenerating(true);
    setEvaluation(null);
    try {
      const data = await generateInterviewQuestions({
        targetRole: role,
        resumeText: activeResumeText || '',
        missingSkills: activeMissingSkills || [],
      });
      setQuestions(data.questions || []);
      setEngineLabel(data.engine || '');
      setSelectedIdx(0);
      setAnswer('');
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  }

  async function handleEvaluate(e) {
    e.preventDefault();
    if (!currentQuestion || answer.trim().length < 15) {
      setError('Write at least a short sentence before submitting for scoring.');
      return;
    }
    setError('');
    setEvaluating(true);
    try {
      const data = await evaluateInterviewAnswer({
        question: currentQuestion.question,
        answer,
        targetRole: role,
        focusArea: currentQuestion.focusArea,
      });
      setEvaluation(data);
      onInterviewScored?.(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setEvaluating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-white">AI Mock Interview Coach</h2>
          <p className="text-sm text-slate-400">
            Generate targeted questions from your skill gaps and receive scored STAR + technical feedback.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
          >
            {ROLE_OPTIONS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-sky-500/20 transition hover:brightness-110 disabled:opacity-60"
          >
            {generating ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {questions.length ? 'Regenerate Set' : 'Generate Questions'}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-300">{error}</div>
      )}

      {!questions.length ? (
        <div className="glass-card flex min-h-[340px] flex-col items-center justify-center rounded-2xl p-10 text-center">
          <Sparkles className="h-11 w-11 text-sky-400" />
          <h3 className="mt-4 text-lg font-bold text-white">Start a tailored mock interview</h3>
          <p className="mt-2 max-w-md text-sm text-slate-400">
            Click <span className="font-semibold text-sky-300">Generate Questions</span> to create 5 role-specific prompts
            focused on architecture, debugging at scale, behavioral STAR stories, and cloud cost efficiency.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-12">
          {/* Question List */}
          <div className="space-y-2.5 xl:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Questions ({questions.length}) {engineLabel && <span className="font-mono normal-case text-slate-500">• {engineLabel}</span>}
            </p>
            {questions.map((q, idx) => (
              <button
                key={q.id || idx}
                onClick={() => {
                  setSelectedIdx(idx);
                  setEvaluation(null);
                  setAnswer('');
                }}
                className={`w-full rounded-xl border p-4 text-left transition ${
                  idx === selectedIdx
                    ? 'border-sky-400/50 bg-sky-500/12 text-white'
                    : 'border-slate-800 bg-slate-900/55 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                  <span className="text-sky-300">{q.category}</span>
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300">{q.difficulty}</span>
                </div>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed">{q.question}</p>
              </button>
            ))}
          </div>

          {/* Active Prompt & Evaluation */}
          <div className="space-y-5 xl:col-span-8">
            <div className="glass-card rounded-2xl p-6">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full border border-sky-500/35 bg-sky-500/10 px-2.5 py-0.5 font-semibold text-sky-300">
                  {currentQuestion.category}
                </span>
                <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-slate-300">
                  Focus: {currentQuestion.focusArea}
                </span>
              </div>
              <h3 className="mt-3 text-lg font-bold leading-snug text-white">{currentQuestion.question}</h3>
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/8 p-3 text-xs text-amber-200">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>Tip: {currentQuestion.tips}</span>
              </div>

              <form onSubmit={handleEvaluate} className="mt-5 space-y-3">
                <textarea
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  rows={6}
                  placeholder="Write your answer using STAR (Situation, Task, Action, Result). Mention AWS services, trade-offs, and concrete metrics…"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/90 p-3.5 text-sm leading-relaxed text-slate-100 outline-none focus:border-sky-400"
                />
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">{answer.trim().split(/\s+/).filter(Boolean).length} words (target: 80–150)</span>
                  <button
                    type="submit"
                    disabled={evaluating}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-110 disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                    {evaluating ? 'Scoring…' : 'Evaluate Answer'}
                  </button>
                </div>
              </form>
            </div>

            {evaluation && (
              <div className="glass-card rounded-2xl p-6">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                  <ScoreRing score={evaluation.overallScore} size={112} label="Answer" />
                  <div className="flex-1 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-emerald-500/15 px-3 py-0.5 text-xs font-semibold text-emerald-300">
                        {evaluation.verdict}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">{evaluation.engine}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        ['Clarity', evaluation.rubric?.clarity],
                        ['Tech Depth', evaluation.rubric?.technicalDepth],
                        ['STAR Structure', evaluation.rubric?.starStructure],
                      ].map(([label, score]) => (
                        <div key={label} className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-center">
                          <p className="text-[11px] text-slate-400">{label}</p>
                          <p className="mt-1 text-lg font-extrabold text-white">{score ?? 0}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-400">Strengths</h4>
                    <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                      {(evaluation.strengths || []).map((s, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-400">How to Level Up</h4>
                    <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                      {(evaluation.improvements || []).map((s, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-5 rounded-xl border border-sky-500/25 bg-sky-500/8 p-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-sky-300">Model Answer Example</h4>
                  <p className="mt-2 text-xs leading-relaxed text-slate-200">{evaluation.idealAnswer}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

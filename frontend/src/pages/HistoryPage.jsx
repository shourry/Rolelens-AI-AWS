import { Trash2, Eye, Clock, Database } from 'lucide-react';
import { SkillBadge } from '../components/SkillBadge';

export function HistoryPage({ analyses, interviews, health, onSelectAnalysis, onDeleteAnalysis }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-white">History & Cloud Persistence</h2>
          <p className="text-sm text-slate-400">
            Browse saved resume evaluations and scored mock interview attempts.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs text-slate-300">
          <Database className="h-3.5 w-3.5 text-sky-400" />
          <span>{health?.mode === 'live-aws' ? 'Amazon DynamoDB (PAY_PER_REQUEST)' : 'Browser LocalStorage (Preview)'}</span>
        </div>
      </div>

      {/* Resume Analyses Table */}
      <div className="glass-card overflow-hidden rounded-2xl">
        <div className="border-b border-slate-800 px-6 py-4">
          <h3 className="text-sm font-bold text-white">Resume Analyses ({analyses.length})</h3>
        </div>
        {analyses.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">No resume analyses saved yet.</div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {analyses.map((item) => (
              <div key={item.id} className="flex flex-col gap-4 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-white">{item.fileName}</p>
                    <SkillBadge label={item.targetRole} variant="bonus" />
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Clock className="h-3 w-3" />
                      {new Date(item.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-xs text-slate-400">{item.summary}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {(item.missingSkills || []).slice(0, 4).map((s) => (
                      <SkillBadge key={s} label={`Missing: ${s}`} variant="missing" />
                    ))}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className={`rounded-xl px-3 py-1.5 text-sm font-extrabold ${
                    item.overallScore >= 80
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : item.overallScore >= 65
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'bg-rose-500/15 text-rose-300'
                  }`}>
                    {item.overallScore}/100
                  </span>
                  <button
                    onClick={() => onSelectAnalysis(item)}
                    className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:border-sky-400 hover:text-white"
                    title="Open report"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => onDeleteAnalysis(item.id)}
                    className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-400 hover:border-rose-500 hover:text-rose-300"
                    title="Delete record"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Mock Interview Log */}
      <div className="glass-card overflow-hidden rounded-2xl">
        <div className="border-b border-slate-800 px-6 py-4">
          <h3 className="text-sm font-bold text-white">Mock Interview Sessions ({interviews.length})</h3>
        </div>
        {interviews.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Score an answer in the Mock Interview Coach to log it here.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {interviews.map((item) => (
              <div key={item.id} className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white">{item.question}</p>
                  <p className="mt-1 line-clamp-1 text-xs text-slate-400">Answer: {item.answerPreview}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3 text-xs">
                  <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-slate-300">{item.verdict}</span>
                  <span className="rounded-xl bg-sky-500/15 px-3 py-1.5 text-sm font-extrabold text-sky-300">
                    {item.overallScore}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

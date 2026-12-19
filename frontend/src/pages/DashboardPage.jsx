import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ArrowRight,
  Award,
  FileCheck2,
  MessageSquareCode,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { SkillBadge } from '../components/SkillBadge';

export function DashboardPage({ analyses, interviews, health, onNavigate, onSelectAnalysis }) {
  const avgScore = analyses.length
    ? Math.round(analyses.reduce((sum, a) => sum + (a.overallScore || 0), 0) / analyses.length)
    : 0;
  const bestScore = analyses.length
    ? Math.max(...analyses.map((a) => a.overallScore || 0))
    : 0;

  const missingCounts = {};
  analyses.forEach((a) => {
    (a.missingSkills || []).forEach((skill) => {
      missingCounts[skill] = (missingCounts[skill] || 0) + 1;
    });
  });
  const topGaps = Object.entries(missingCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const chartData = [...analyses]
    .reverse()
    .map((a, idx) => ({
      label: `#${idx + 1}`,
      score: a.overallScore,
      keywords: a.scores?.keywordMatch ?? a.overallScore,
      role: a.targetRole,
    }));

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="glass-card relative overflow-hidden rounded-2xl p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full bg-amber-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-52 w-52 rounded-full bg-sky-500/15 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              Serverless Career & GenAI Copilot on AWS
            </div>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Turn your resume into an interview-ready cloud profile.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              Upload a PDF or paste your resume to get ATS scoring, job-description skill gaps, quantified bullet rewrites,
              and tailored mock interviews powered by <span className="font-semibold text-amber-300">AWS Lambda</span>,{' '}
              <span className="font-semibold text-sky-300">DynamoDB</span>,{' '}
              <span className="font-semibold text-emerald-300">S3</span>, and{' '}
              <span className="font-semibold text-purple-300">Amazon Bedrock</span>.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate('analyzer')}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-orange-500/20 transition hover:brightness-110"
            >
              Analyze Resume
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => onNavigate('interview')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-5 py-3 text-sm font-semibold text-white transition hover:border-sky-400/50 hover:bg-slate-800"
            >
              <MessageSquareCode className="h-4 w-4 text-sky-400" />
              Mock Interview
            </button>
          </div>
        </div>
      </section>

      {/* KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Saved Analyses', value: analyses.length, sub: health?.mode === 'live-aws' ? 'Stored in DynamoDB' : 'Local browser store', icon: FileCheck2, accent: 'text-sky-400' },
          { label: 'Average ATS Score', value: `${avgScore}/100`, sub: 'Across saved evaluations', icon: TrendingUp, accent: 'text-amber-400' },
          { label: 'Best Score', value: `${bestScore}/100`, sub: bestScore >= 80 ? 'Strong match tier' : 'Keep iterating!', icon: Award, accent: 'text-emerald-400' },
          { label: 'Mock Answers Scored', value: interviews.length, sub: 'STAR + technical rubric', icon: MessageSquareCode, accent: 'text-purple-400' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="glass-card rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-slate-400">{card.label}</span>
                <Icon className={`h-4 w-4 ${card.accent}`} />
              </div>
              <p className="mt-3 text-3xl font-extrabold text-white">{card.value}</p>
              <p className="mt-1 text-xs text-slate-400">{card.sub}</p>
            </div>
          );
        })}
      </section>

      {/* Chart + Skill Gaps */}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="glass-card rounded-2xl p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">ATS Readiness Trajectory</h3>
              <p className="text-xs text-slate-400">Overall score vs. keyword coverage across your drafts</p>
            </div>
          </div>
          <div className="mt-5 h-64 w-full">
            {chartData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="kwGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} />
                  <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{ background: '#0f172a', border: '1px solid rgba(148,163,184,0.2)', borderRadius: '12px', color: '#f8fafc' }}
                  />
                  <Area type="monotone" dataKey="score" name="Overall ATS" stroke="#f59e0b" strokeWidth={2.5} fill="url(#scoreGrad)" />
                  <Area type="monotone" dataKey="keywords" name="Keyword Match" stroke="#38bdf8" strokeWidth={2} fill="url(#kwGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Run your first resume analysis to plot progress.
              </div>
            )}
          </div>
        </div>

        <div className="glass-card rounded-2xl p-6">
          <h3 className="text-base font-bold text-white">Top Missing Skills</h3>
          <p className="text-xs text-slate-400">Highest-leverage gaps across your analyses</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {topGaps.length ? (
              topGaps.map(([skill, count]) => (
                <SkillBadge key={skill} variant="missing" label={`${skill} ×${count}`} />
              ))
            ) : (
              <p className="text-sm text-slate-400">No missing skills flagged yet.</p>
            )}
          </div>

          <h4 className="mt-7 text-xs font-semibold uppercase tracking-wider text-slate-400">Recent Analyses</h4>
          <div className="mt-3 space-y-2.5">
            {analyses.slice(0, 3).map((item) => (
              <button
                key={item.id}
                onClick={() => onSelectAnalysis(item)}
                className="flex w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5 text-left transition hover:border-amber-400/40"
              >
                <div className="min-w-0 pr-3">
                  <p className="truncate text-sm font-medium text-slate-100">{item.fileName}</p>
                  <p className="truncate text-xs text-slate-400">{item.targetRole}</p>
                </div>
                <span className={`shrink-0 rounded-lg px-2 py-1 text-xs font-bold ${
                  item.overallScore >= 80
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : item.overallScore >= 65
                      ? 'bg-amber-500/15 text-amber-300'
                      : 'bg-rose-500/15 text-rose-300'
                }`}>
                  {item.overallScore}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

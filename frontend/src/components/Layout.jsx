import {
  LayoutDashboard,
  FileSearch,
  MessageSquareCode,
  History,
  Network,
  Sparkles,
} from 'lucide-react';
import { StatusPill } from './StatusPill';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'analyzer', label: 'Resume Analyzer', icon: FileSearch },
  { id: 'interview', label: 'Mock Interview', icon: MessageSquareCode },
  { id: 'history', label: 'History & Logs', icon: History },
  { id: 'architecture', label: 'AWS Architecture', icon: Network },
];

export function Layout({ activePage, onNavigate, health, children }) {
  return (
    <div className="min-h-screen aws-grid-bg text-slate-100">
      <div className="mx-auto flex min-h-screen max-w-[1440px] flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="border-b border-slate-800/80 bg-slate-950/75 px-4 py-4 backdrop-blur-xl lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r lg:px-5 lg:py-6">
          <div className="flex items-center justify-between lg:block">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 text-slate-950 shadow-lg shadow-orange-500/20">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-base font-bold tracking-tight text-white">RoleLens AI</h1>
                <p className="text-[11px] font-medium text-amber-400/90">AWS Winter League 2026</p>
              </div>
            </div>
            <div className="lg:hidden">
              <StatusPill health={health} />
            </div>
          </div>

          <nav className="mt-4 flex gap-1.5 overflow-x-auto pb-1 lg:mt-8 lg:flex-col lg:overflow-visible lg:pb-0">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  className={`flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                    active
                      ? 'bg-gradient-to-r from-amber-500/20 to-sky-500/10 text-white ring-1 ring-amber-400/35'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-amber-400' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-8 hidden space-y-3 lg:block">
            <div className="rounded-xl border border-slate-800/90 bg-slate-900/60 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Backend Status</p>
              <div className="mt-2">
                <StatusPill health={health} />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                {health?.mode === 'live-aws'
                  ? `Connected to Lambda, DynamoDB, S3 & ${health.bedrockEnabled ? 'Bedrock' : 'Heuristic AI'}.`
                  : 'Running offline preview engine. Deploy backend/template.yaml to switch to live AWS.'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800/70 bg-slate-900/40 p-3.5 text-xs text-slate-400">
              <p className="font-semibold text-slate-200">Core AWS Stack</p>
              <p className="mt-1 leading-relaxed">
                Amplify • API Gateway • Lambda • DynamoDB • S3 • Bedrock • CloudWatch • SAM
              </p>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

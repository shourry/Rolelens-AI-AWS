import { Cloud, Cpu, AlertTriangle } from 'lucide-react';

export function StatusPill({ health }) {
  if (!health) return null;
  if (health.mode === 'live-aws') {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-3 py-1.5 text-xs font-medium text-emerald-300">
        <Cloud className="h-3.5 w-3.5" />
        <span>AWS Live • {health.region}</span>
      </div>
    );
  }
  if (health.mode === 'unreachable') {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-rose-500/35 bg-rose-500/12 px-3 py-1.5 text-xs font-medium text-rose-300">
        <AlertTriangle className="h-3.5 w-3.5" />
        <span>API Unreachable</span>
      </div>
    );
  }
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/35 bg-amber-500/12 px-3 py-1.5 text-xs font-medium text-amber-300">
      <Cpu className="h-3.5 w-3.5" />
      <span>Preview Mode</span>
    </div>
  );
}

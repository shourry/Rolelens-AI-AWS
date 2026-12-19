export function SkillBadge({ label, variant = 'neutral' }) {
  const styles = {
    matched: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-300',
    missing: 'border-rose-500/30 bg-rose-500/12 text-rose-300',
    bonus: 'border-sky-500/30 bg-sky-500/12 text-sky-300',
    neutral: 'border-slate-600/40 bg-slate-800/60 text-slate-300',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${styles[variant] || styles.neutral}`}>
      {label}
    </span>
  );
}

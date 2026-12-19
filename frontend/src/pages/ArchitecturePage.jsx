import {
  Globe,
  ShieldCheck,
  Zap,
  Database,
  HardDrive,
  Sparkles,
  Activity,
  FileCode2,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { getApiBaseUrl, getWorkspaceId } from '../lib/api';

const AWS_SERVICES = [
  {
    name: 'AWS Amplify Hosting',
    role: 'Frontend CI/CD & CDN',
    desc: 'Builds and serves the React + Vite SPA globally with HTTPS and automatic deployments from GitHub.',
    icon: Globe,
    color: 'text-amber-400',
  },
  {
    name: 'Amazon API Gateway (HTTP API)',
    role: 'Serverless API Edge',
    desc: 'Routes REST requests (/health, /upload-url, /analyze, /analyses, /interview/*) with managed CORS.',
    icon: ShieldCheck,
    color: 'text-sky-400',
  },
  {
    name: 'AWS Lambda (Python 3.12 arm64)',
    role: 'Serverless Compute',
    desc: 'Runs resume scoring, S3 presigning, DynamoDB CRUD, and Bedrock orchestration with zero idle cost.',
    icon: Zap,
    color: 'text-orange-400',
  },
  {
    name: 'Amazon Bedrock (Converse API)',
    role: 'Generative AI Engine',
    desc: 'Powers intelligent resume coaching, bullet rewrites, and mock interview evaluation with heuristic fallback.',
    icon: Sparkles,
    color: 'text-purple-400',
  },
  {
    name: 'Amazon DynamoDB',
    role: 'NoSQL Persistence',
    desc: 'Single-table PAY_PER_REQUEST design storing analyses and interview sessions with point-in-time recovery.',
    icon: Database,
    color: 'text-blue-400',
  },
  {
    name: 'Amazon S3',
    role: 'Encrypted Document Storage',
    desc: 'Private bucket with SSE-S3 encryption, blocked public access, presigned PUT URLs, and 30-day lifecycle expiry.',
    icon: HardDrive,
    color: 'text-emerald-400',
  },
  {
    name: 'Amazon CloudWatch',
    role: 'Observability & Logs',
    desc: 'Captures structured JSON latency/status events from Lambda with 14-day Free-Tier-friendly log retention.',
    icon: Activity,
    color: 'text-rose-400',
  },
  {
    name: 'AWS SAM / CloudFormation',
    role: 'Infrastructure as Code',
    desc: 'Defines the entire backend stack, IAM least-privilege policies, and outputs in backend/template.yaml.',
    icon: FileCode2,
    color: 'text-cyan-400',
  },
];

export function ArchitecturePage({ health }) {
  const apiBase = getApiBaseUrl();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-white">AWS Serverless Architecture</h2>
        <p className="text-sm text-slate-400">
          Every component is designed for meaningful AWS integration, security best practices, and Free-Tier efficiency.
        </p>
      </div>

      {/* Live Diagnostics */}
      <div className="glass-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold text-white">Live Environment Diagnostics</h3>
          <span className="font-mono text-xs text-slate-400">Workspace: {getWorkspaceId()}</span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Connection Mode', health?.mode === 'live-aws' ? 'Live AWS Backend' : 'Local Preview Engine'],
            ['AWS Region', health?.region || 'Not connected'],
            ['API Endpoint', apiBase ? new URL(apiBase).host : 'VITE_API_BASE_URL unset'],
            ['Bedrock Model', health?.bedrockModelId || 'amazon.nova-lite-v1:0'],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-slate-800 bg-slate-900/65 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">{k}</p>
              <p className="mt-1 truncate font-mono text-xs font-semibold text-white">{v}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Request Flow */}
      <div className="glass-card rounded-2xl p-6">
        <h3 className="text-base font-bold text-white">End-to-End Request Flow</h3>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-xs font-semibold">
          {[
            'React + Vite (Amplify)',
            'API Gateway (HTTP API)',
            'AWS Lambda (Python 3.12)',
            'Amazon S3 (Presigned URL)',
            'Amazon Bedrock (Converse)',
            'Amazon DynamoDB (History)',
            'CloudWatch Logs',
          ].map((node, i, arr) => (
            <div key={node} className="flex items-center gap-3">
              <div className="rounded-xl border border-slate-700 bg-slate-900/85 px-3.5 py-2.5 text-slate-100 shadow">
                {node}
              </div>
              {i < arr.length - 1 && <ArrowRight className="h-4 w-4 text-amber-400" />}
            </div>
          ))}
        </div>
      </div>

      {/* Service Cards */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {AWS_SERVICES.map((svc) => {
          const Icon = svc.icon;
          return (
            <div key={svc.name} className="glass-card rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <Icon className={`h-5 w-5 ${svc.color}`} />
                <CheckCircle2 className="h-4 w-4 text-emerald-400/70" />
              </div>
              <h4 className="mt-3 text-sm font-bold text-white">{svc.name}</h4>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300/90">{svc.role}</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">{svc.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

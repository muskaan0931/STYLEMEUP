import { COLOR_SWATCHES } from '@/types';
import { Star, Heart } from 'lucide-react';

export function ColorDots({ colors, size = 'md' }: { colors: string[]; size?: 'sm' | 'md' }) {
  const d = size === 'sm' ? 'w-3 h-3' : 'w-4 h-4';
  return (
    <div className="flex items-center gap-1.5">
      {colors.map((c) => (
        <span
          key={c}
          className={`${d} rounded-full border border-taupe-100 ring-1 ring-white`}
          style={{ backgroundColor: COLOR_SWATCHES[c] ?? '#ccc' }}
          title={c}
        />
      ))}
    </div>
  );
}

export function FavoriteStar({
  active,
  onClick,
  className = '',
}: {
  active: boolean;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className={`w-8 h-8 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-soft hover:scale-110 transition-all ${
        active ? 'text-accent-500' : 'text-taupe-300 hover:text-taupe-400'
      } ${className}`}
      aria-label={active ? 'Remove favorite' : 'Add favorite'}
    >
      <Heart className="w-4 h-4" fill={active ? 'currentColor' : 'none'} />
    </button>
  );
}

export function SaveToggle({
  saved,
  onClick,
  label,
}: {
  saved: boolean;
  onClick?: () => void;
  label?: string;
}) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className={saved ? 'btn-secondary btn-sm' : 'btn-primary btn-sm'}
    >
      <Star className="w-3.5 h-3.5" fill={saved ? 'currentColor' : 'none'} />
      {label ?? (saved ? 'Saved' : 'Save')}
    </button>
  );
}

export function ScoreBadge({ score, size = 'md' }: { score: number; size?: 'sm' | 'md' | 'lg' }) {
  const color =
    score >= 85
      ? 'bg-success-500/10 text-success-600 border-success-500/20'
      : score >= 70
      ? 'bg-sage-100 text-sage-600 border-sage-200'
      : score >= 55
      ? 'bg-accent-100 text-accent-600 border-accent-200'
      : 'bg-error-500/10 text-error-600 border-error-500/20';
  const sz = size === 'sm' ? 'text-xs px-2 py-0.5' : size === 'lg' ? 'text-base px-3.5 py-1.5' : 'text-sm px-3 py-1';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${color} ${sz}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
      {score}/100
    </span>
  );
}

export function ScoreRing({ score, size = 120 }: { score: number; size?: number }) {
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (score / 100) * c;
  const color =
    score >= 85 ? '#5e8c6a' : score >= 70 ? '#859578' : score >= 55 ? '#c97a55' : '#b3503f';
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#ebe5d4" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.16,1,0.3,1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-serif text-2xl font-semibold text-charcoal-700">{score}</span>
        <span className="text-[10px] uppercase tracking-wider text-taupe-400">/ 100</span>
      </div>
    </div>
  );
}

export function ScoreMeter({ score, label, note }: { score: number; label: string; note?: string }) {
  const color =
    score >= 85 ? 'bg-success-500' : score >= 70 ? 'bg-sage-400' : score >= 55 ? 'bg-accent-400' : 'bg-error-500';
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-sm font-medium text-charcoal-600">{label}</span>
        <span className="text-sm font-semibold text-charcoal-700">{score}</span>
      </div>
      <div className="h-2 rounded-full bg-ivory-200 overflow-hidden">
        <div
          className={`h-full rounded-full ${color} transition-all duration-700`}
          style={{ width: `${score}%` }}
        />
      </div>
      {note && <p className="text-xs text-taupe-400 mt-1.5 leading-relaxed">{note}</p>}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: typeof Star;
  title: string;
  description: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="card p-10 sm:p-14 flex flex-col items-center text-center animate-fadeIn">
      <div className="w-16 h-16 rounded-full bg-ivory-200 flex items-center justify-center mb-5">
        <Icon className="w-7 h-7 text-taupe-300" strokeWidth={1.6} />
      </div>
      <h3 className="font-serif text-xl font-semibold text-charcoal-700 mb-2">{title}</h3>
      <p className="text-sm text-taupe-400 max-w-md leading-relaxed mb-6">{description}</p>
      {action && (
        <button onClick={action.onClick} className="btn-accent">
          {action.label}
        </button>
      )}
    </div>
  );
}

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="card p-10 flex flex-col items-center text-center animate-fadeIn">
      <div className="w-10 h-10 rounded-full border-2 border-ivory-200 border-t-accent-400 animate-spin mb-4" />
      <p className="text-sm text-taupe-400">{label}</p>
    </div>
  );
}

export function SectionHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-4 mb-5 flex-wrap">
      <div>
        <h2 className="section-title">{title}</h2>
        {subtitle && <p className="text-sm text-taupe-400 mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

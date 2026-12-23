// Shared design kit: every page builds from these so the whole portal looks like one product.
import type { LucideIcon } from 'lucide-react';
import { Loader2 } from 'lucide-react';
import { AnimatedNumber } from './motion';

export { Tabs, AnimatedNumber } from './motion';

const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ');

// ---------- Buttons ----------
const BUTTON_VARIANTS = {
  primary: 'bg-gradient-to-b from-indigo-500 to-indigo-600 text-white shadow-sm shadow-indigo-600/20 ring-1 ring-inset ring-white/10 hover:-translate-y-px hover:shadow-lg hover:shadow-indigo-600/30 hover:from-indigo-500 hover:to-indigo-700',
  secondary: 'bg-white text-slate-700 ring-1 ring-inset ring-slate-300 shadow-sm hover:-translate-y-px hover:bg-slate-50 hover:shadow-md hover:ring-slate-400/70',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  danger: 'bg-gradient-to-b from-rose-500 to-rose-600 text-white shadow-sm shadow-rose-600/20 hover:-translate-y-px hover:shadow-lg hover:shadow-rose-600/30',
  success: 'bg-gradient-to-b from-emerald-500 to-emerald-600 text-white shadow-sm shadow-emerald-600/20 hover:-translate-y-px hover:shadow-lg hover:shadow-emerald-600/30',
  dark: 'bg-gradient-to-b from-slate-800 to-slate-900 text-white shadow-sm hover:-translate-y-px hover:shadow-lg hover:shadow-slate-900/25',
};
const BUTTON_SIZES = { xs: 'h-7 px-2.5 text-xs gap-1.5', sm: 'h-8 px-3 text-xs gap-1.5', md: 'h-10 px-4 text-sm gap-2', lg: 'h-11 px-5 text-sm gap-2' };

export function Button({ variant = 'primary', size = 'md', icon: Icon, loading, className, children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof BUTTON_VARIANTS;
  size?: keyof typeof BUTTON_SIZES;
  icon?: LucideIcon;
  loading?: boolean;
}) {
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={cx(
        'inline-flex select-none items-center justify-center whitespace-nowrap rounded-lg font-semibold transition-[transform,box-shadow,background-color,color,opacity] duration-200 ease-[var(--ease-out)] active:translate-y-0 active:scale-[0.97] active:duration-75 disabled:pointer-events-none disabled:opacity-50',
        BUTTON_VARIANTS[variant], BUTTON_SIZES[size], className,
      )}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : Icon && <Icon className="size-4 shrink-0" aria-hidden />}
      {children}
    </button>
  );
}

// ---------- Surfaces ----------
export function Card({ className, children, interactive }: { className?: string; children: React.ReactNode; interactive?: boolean }) {
  return (
    <section className={cx(
      'rounded-2xl bg-white ring-1 ring-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)] transition-[transform,box-shadow] duration-300 ease-[var(--ease-out)]',
      interactive && 'hover:-translate-y-1 hover:shadow-[0_2px_4px_rgba(15,23,42,0.04),0_18px_40px_-16px_rgba(79,70,229,0.28)]',
      className,
    )}>
      {children}
    </section>
  );
}

// A shimmering placeholder while data loads.
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cx('skeleton block rounded-md', className)} />;
}

export function CardHeader({ title, description, icon: Icon, actions }: { title: string; description?: React.ReactNode; icon?: LucideIcon; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
      <div className="flex min-w-0 items-start gap-3">
        {Icon && <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600"><Icon className="size-4" aria-hidden /></span>}
        <div className="min-w-0">
          <h2 className="font-semibold text-slate-900">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const TONES = {
  slate: { icon: 'bg-slate-100 text-slate-600', value: 'text-slate-900' },
  indigo: { icon: 'bg-indigo-50 text-indigo-600', value: 'text-slate-900' },
  emerald: { icon: 'bg-emerald-50 text-emerald-600', value: 'text-emerald-700' },
  rose: { icon: 'bg-rose-50 text-rose-600', value: 'text-rose-600' },
  amber: { icon: 'bg-amber-50 text-amber-600', value: 'text-amber-700' },
  violet: { icon: 'bg-violet-50 text-violet-600', value: 'text-slate-900' },
  sky: { icon: 'bg-sky-50 text-sky-600', value: 'text-slate-900' },
};
export type Tone = keyof typeof TONES;

export function StatCard({ label, value, hint, icon: Icon, tone = 'slate', footer }: {
  label: string; value: React.ReactNode; hint?: React.ReactNode; icon?: LucideIcon; tone?: Tone; footer?: React.ReactNode;
}) {
  return (
    <Card className="group p-5" interactive>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        {Icon && <span className={cx('flex size-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-500 ease-[var(--ease-spring)] group-hover:-rotate-6 group-hover:scale-110', TONES[tone].icon)}><Icon className="size-[18px]" aria-hidden /></span>}
      </div>
      <p className={cx('mt-1 text-2xl font-bold tabular-nums tracking-tight sm:text-[28px]', TONES[tone].value)}><AnimatedNumber value={value} /></p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {footer && <div className="mt-3">{footer}</div>}
    </Card>
  );
}

const BADGES = {
  slate: 'bg-slate-100 text-slate-700 ring-slate-200',
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  violet: 'bg-violet-50 text-violet-700 ring-violet-200',
  sky: 'bg-sky-50 text-sky-700 ring-sky-200',
};
export function Badge({ tone = 'slate', children, dot }: { tone?: keyof typeof BADGES; children: React.ReactNode; dot?: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset', BADGES[tone])}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, body, action }: { icon: LucideIcon; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex animate-slide-up flex-col items-center px-4 py-12 text-center">
      <span className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500"><Icon className="size-6" aria-hidden /></span>
      <p className="font-semibold text-slate-900">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-slate-500">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// ---------- Tabs: see motion.tsx (the highlight slides) ----------

// ---------- Forms ----------
export const inputClass =
  'block w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 transition-[box-shadow,background-color] duration-200 placeholder:text-slate-400 hover:ring-slate-400 focus:shadow-[0_0_0_4px_rgba(99,102,241,0.12)] focus:ring-2 focus:ring-inset focus:ring-indigo-500 focus:outline-none disabled:bg-slate-50';

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

// ---------- Tables ----------
export const table = {
  wrap: 'scroll-thin relative overflow-x-auto', // relative: keeps sr-only labels inside the scroll area
  table: 'w-full text-left text-sm',
  head: 'border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500',
  th: 'px-4 py-3 whitespace-nowrap',
  body: 'rows-in divide-y divide-slate-100',
  row: 'transition-colors duration-150 hover:bg-indigo-50/40',
  td: 'px-4 py-3',
};

// Heading row between the Regular and Readd groups in a student table.
export function GroupHeading({ colSpan, label, count, cohort }: { colSpan: number; label: string; count: number; cohort: 'regular' | 'readd' }) {
  return (
    <tr className={cohort === 'readd' ? 'bg-amber-50/70' : 'bg-slate-50'}>
      <td colSpan={colSpan} className={cx('px-4 py-2 text-xs font-semibold uppercase tracking-wide', cohort === 'readd' ? 'text-amber-800' : 'text-slate-500')}>
        {label} · {count} student{count === 1 ? '' : 's'}
      </td>
    </tr>
  );
}

export function ReaddBadge() {
  return <span className="ml-1.5 inline-flex rounded-full bg-amber-100 px-1.5 py-px align-middle text-[10px] font-bold uppercase tracking-wide text-amber-800 ring-1 ring-inset ring-amber-200">Readd</span>;
}

export function CohortSelect({ value, onChange, className }: { value: 'all' | 'regular' | 'readd'; onChange: (v: 'all' | 'regular' | 'readd') => void; className?: string }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value as 'all' | 'regular' | 'readd')} className={cx(inputClass, className)} aria-label="Regular or Readd">
      <option value="all">Regular + Readd</option>
      <option value="regular">Regular only</option>
      <option value="readd">Readd only</option>
    </select>
  );
}

export const taka = (amount: number) => `৳${Math.round(amount).toLocaleString()}`;
export { cx };

// One-tap semester filter: "All" plus every semester that has students, with how many.
export function SemesterChips({ value, onChange, counts, always, className }: {
  value: string;
  onChange: (value: string) => void;
  counts: Record<number, number>;
  always?: number[]; // semesters shown even with no students (e.g. for Curriculum)
  className?: string;
}) {
  const semesters = [...new Set([...(always ?? []), ...Object.keys(counts).map(Number).filter((s) => counts[s] > 0)])].sort((a, b) => a - b);
  const total = semesters.reduce((sum, s) => sum + (counts[s] ?? 0), 0);
  const chip = (id: string, label: string, n: number) => (
    <button
      key={id}
      type="button"
      onClick={() => onChange(id)}
      aria-pressed={value === id}
      className={cx(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset transition-all duration-300 ease-[var(--ease-out)] active:scale-95',
        value === id ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25 ring-indigo-600' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50 hover:text-slate-900',
      )}
    >
      {label}
      <span className={cx('rounded-full px-1.5 text-[10px]', value === id ? 'bg-white/20' : 'bg-slate-100 text-slate-500')}>{n}</span>
    </button>
  );
  return (
    <div className={cx('scroll-thin -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1', className)} role="group" aria-label="Semester">
      {chip('All', 'All semesters', total)}
      {semesters.map((s) => chip(String(s), `Semester ${s}`, counts[s] ?? 0))}
    </div>
  );
}

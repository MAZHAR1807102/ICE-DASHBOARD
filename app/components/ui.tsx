// Shared design kit: every page builds from these so the whole portal looks like one product.
import type { LucideIcon } from 'lucide-react';
import { Loader2 } from 'lucide-react';
import { cloneElement, isValidElement, useId } from 'react';
import { AnimatedNumber } from './motion';

export { Tabs, AnimatedNumber } from './motion';

const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ');

// ---------- Buttons ----------
// Ink buttons; on hover a yellow bar lights along the bottom edge.
const BUTTON_VARIANTS = {
  primary: 'bg-indigo-600 text-white shadow-[inset_0_-2px_0_rgba(0,0,0,0.25)] hover:-translate-y-px hover:bg-indigo-700 hover:shadow-[inset_0_-3px_0_var(--volt),0_10px_24px_-12px_rgba(33,63,70,0.6)]',
  secondary: 'bg-white text-slate-800 ring-1 ring-inset ring-slate-300 hover:-translate-y-px hover:ring-indigo-600 hover:shadow-[inset_0_-2px_0_var(--volt)]',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  danger: 'bg-rose-600 text-white shadow-[inset_0_-2px_0_rgba(0,0,0,0.2)] hover:-translate-y-px hover:bg-rose-700 hover:shadow-[0_10px_24px_-12px_rgba(225,29,72,0.6)]',
  success: 'bg-emerald-600 text-white shadow-[inset_0_-2px_0_rgba(0,0,0,0.2)] hover:-translate-y-px hover:bg-emerald-700 hover:shadow-[0_10px_24px_-12px_rgba(5,150,105,0.6)]',
  dark: 'bg-indigo-900 text-white shadow-[inset_0_-2px_0_rgba(0,0,0,0.3)] hover:-translate-y-px hover:bg-indigo-800 hover:shadow-[inset_0_-3px_0_var(--volt)]',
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
      'hud-corners rounded-2xl bg-white ring-1 ring-slate-300/70 shadow-[0_1px_0_rgba(33,63,70,0.05)] transition-[transform,box-shadow] duration-300 ease-[var(--ease-out)]',
      interactive && 'hover:-translate-y-1 hover:ring-indigo-600/40 hover:shadow-[0_18px_36px_-18px_rgba(33,63,70,0.45)]',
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
        {Icon && <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md text-indigo-600 ring-1 ring-inset ring-indigo-600/60"><Icon className="size-4" aria-hidden /></span>}
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold text-slate-900">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-6">
      {/* Technical rule above the title: a yellow marker, a label, a hairline with ticks. */}
      <div className="mb-3 flex items-center gap-3" aria-hidden>
        <span className="size-2.5 bg-volt-500 ring-1 ring-indigo-600" />
        <span className="hud-label">Dept. of CSE // Imperial College</span>
        <span className="h-px flex-1 bg-[linear-gradient(90deg,rgba(33,63,70,0.35)_0_1px,transparent_1px_40px)] bg-[length:40px_1px] [background-color:rgba(33,63,70,0.18)]" />
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold leading-none text-slate-900 sm:text-[40px]">{title}</h1>
          {description && <p className="mt-2 text-sm text-slate-500">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

const TONES = {
  slate: { icon: 'text-slate-600 ring-slate-400/60', value: 'text-slate-900' },
  indigo: { icon: 'text-indigo-600 ring-indigo-600/60', value: 'text-slate-900' },
  emerald: { icon: 'text-emerald-600 ring-emerald-500/60', value: 'text-emerald-700' },
  rose: { icon: 'text-rose-600 ring-rose-500/60', value: 'text-rose-600' },
  amber: { icon: 'text-amber-600 ring-amber-500/60', value: 'text-amber-700' },
  violet: { icon: 'text-violet-600 ring-violet-600/60', value: 'text-slate-900' },
  sky: { icon: 'text-sky-600 ring-sky-600/60', value: 'text-slate-900' },
};
export type Tone = keyof typeof TONES;

export function StatCard({ label, value, hint, icon: Icon, tone = 'slate', footer }: {
  label: string; value: React.ReactNode; hint?: React.ReactNode; icon?: LucideIcon; tone?: Tone; footer?: React.ReactNode;
}) {
  return (
    <Card className="group overflow-hidden p-5" interactive>
      {/* Yellow marker that slides in on hover. */}
      <span aria-hidden className="absolute left-0 top-5 h-7 w-1 origin-top scale-y-0 bg-volt-500 transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-y-100" />
      <div className="flex items-start justify-between gap-3">
        <p className="hud-label !text-[10.5px]">{label}</p>
        {Icon && <span className={cx('flex size-9 shrink-0 items-center justify-center rounded-md ring-1 ring-inset transition-transform duration-500 ease-[var(--ease-spring)] group-hover:rotate-90', TONES[tone].icon)}><Icon className="size-[18px] transition-transform duration-500 group-hover:-rotate-90" aria-hidden /></span>}
      </div>
      {/* "—" means still loading: a shimmer the size of the number. */}
      {value === '—'
        ? <Skeleton className="mb-1 mt-2.5 h-8 w-28" />
        : <p className={cx('mt-1 font-display text-3xl font-semibold tabular-nums sm:text-[34px]', TONES[tone].value)}><AnimatedNumber value={value} /></p>}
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
    <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm px-2 py-0.5 text-xs font-semibold ring-1 ring-inset', BADGES[tone])}>
      {dot && <span className="size-1.5 bg-current" aria-hidden />}
      {children}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, body, action }: { icon: LucideIcon; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex animate-slide-up flex-col items-center px-4 py-12 text-center">
      <span className="hud-corners mb-3 flex size-12 items-center justify-center rounded-md bg-slate-50 text-slate-500 ring-1 ring-inset ring-slate-300"><Icon className="size-6" aria-hidden /></span>
      <p className="font-semibold text-slate-900">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-slate-500">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// ---------- Tabs: see motion.tsx (the highlight slides) ----------

// ---------- Forms ----------
export const inputClass =
  'block w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm ring-1 ring-inset ring-slate-400 transition-[box-shadow,background-color] duration-200 placeholder:text-slate-500 hover:ring-slate-500 focus:shadow-[0_0_0_4px_rgba(33,63,70,0.12)] focus:ring-2 focus:ring-inset focus:ring-indigo-500 focus:outline-none disabled:bg-slate-50';

// The hint sits outside the label (so it isn't read as part of the field's name) and is linked to
// the field with aria-describedby instead.
export function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  const hintId = useId();
  const control = hint && isValidElement<{ 'aria-describedby'?: string }>(children)
    ? cloneElement(children, { 'aria-describedby': cx(children.props['aria-describedby'], hintId) })
    : children;
  return (
    <div className={cx('block', className)}>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
        {control}
      </label>
      {hint && <p id={hintId} className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

// ---------- Tables ----------
export const table = {
  wrap: 'scroll-thin relative overflow-x-auto', // relative: keeps sr-only labels inside the scroll area
  table: 'w-full text-left text-sm',
  head: 'border-b border-slate-300/70 bg-slate-50 text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500',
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
        'inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ring-1 ring-inset transition-all duration-300 ease-[var(--ease-out)] active:scale-95',
        value === id ? 'bg-indigo-600 text-white shadow-[inset_0_-2px_0_var(--volt)] ring-indigo-600' : 'bg-white text-slate-600 ring-slate-300 hover:ring-indigo-600/60 hover:text-slate-900',
      )}
    >
      {label}
      <span className={cx('rounded-sm px-1.5 text-[10px] tabular-nums', value === id ? 'bg-volt-500 font-bold text-indigo-900' : 'bg-slate-100 text-slate-500')}>{n}</span>
    </button>
  );
  return (
    <div className={cx('scroll-thin -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1', className)} role="group" aria-label="Semester">
      {chip('All', 'All semesters', total)}
      {semesters.map((s) => chip(String(s), `Semester ${s}`, counts[s] ?? 0))}
    </div>
  );
}

import Link from 'next/link';
import { GraduationCap } from 'lucide-react';

// Logo mark + wordmark used in every top bar and on the sign-in screens: an ink tile with a yellow notch.
export default function Brand({ subtitle, href = '/', inverted = false }: { subtitle?: string; href?: string; inverted?: boolean }) {
  return (
    <Link href={href} className="group flex min-w-0 items-center gap-2.5">
      <span className={`relative flex size-9 shrink-0 items-center justify-center rounded-md ${inverted ? 'bg-white/10 text-white ring-1 ring-white/30' : 'bg-indigo-600 text-white'}`}>
        <GraduationCap className="size-5 transition-transform duration-500 ease-[var(--ease-spring)] group-hover:-rotate-12" aria-hidden />
        <span aria-hidden className="absolute -right-0.5 -top-0.5 size-2.5 bg-volt-500 ring-2 ring-white transition-transform duration-300 group-hover:scale-125" />
      </span>
      <span className="min-w-0 leading-tight">
        <span className={`block truncate font-display text-[16px] font-semibold tracking-wide ${inverted ? 'text-white' : 'text-slate-900'}`}>CSE Portal</span>
        {subtitle && <span className={`block truncate text-[10px] font-bold uppercase tracking-[0.14em] ${inverted ? 'text-indigo-100' : 'text-slate-500'}`}>{subtitle}</span>}
      </span>
    </Link>
  );
}

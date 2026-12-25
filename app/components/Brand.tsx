import Image from 'next/image';
import Link from 'next/link';

// Logo mark + wordmark used in every top bar and on the sign-in screens: the Imperial College of
// Engineering shield, then the portal name. mark={false} drops the shield where the page already
// shows it large (the home page), so the college is introduced once.
export default function Brand({ subtitle, href = '/', inverted = false, mark = true }: { subtitle?: string; href?: string; inverted?: boolean; mark?: boolean }) {
  return (
    <Link href={href} className="group flex min-w-0 items-center gap-2.5">
      {mark && <Image
        src="/ice-logo.png"
        alt="Imperial College of Engineering"
        width={186}
        height={262}
        priority
        className={`h-10 w-auto shrink-0 transition-transform duration-500 ease-[var(--ease-spring)] group-hover:-rotate-6 group-hover:scale-105 ${inverted ? 'drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]' : ''}`}
      />}
      <span className="min-w-0 leading-tight">
        <span className={`block truncate font-display text-[16px] font-semibold tracking-wide ${inverted ? 'text-white' : 'text-slate-900'}`}>CSE Portal</span>
        {subtitle && <span className={`block truncate text-[10px] font-bold uppercase tracking-[0.14em] ${inverted ? 'text-indigo-100' : 'text-slate-500'}`}>{subtitle}</span>}
      </span>
    </Link>
  );
}

import Link from 'next/link';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import Brand from './Brand';
import Artwork from './Artwork';

// Split-screen sign-in: brand panel on the left (desktop), form on the right; single column on phones.
export default function AuthLayout({ title, subtitle, highlights, accent = 'from-indigo-600 via-indigo-600 to-violet-700', children, footer }: {
  title: string;
  subtitle: string;
  highlights: string[];
  accent?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className={`on-dark relative hidden overflow-hidden bg-gradient-to-br ${accent} p-12 lg:flex lg:flex-col lg:justify-between`}>
        {/* A living artwork: drifting lines that follow the pointer, darkened behind the text. */}
        <Artwork tone="dark" intensity="bold" className="absolute inset-0 animate-[fade-in_2s_var(--ease-out)_both] [mask-image:radial-gradient(75%_42%_at_35%_58%,rgba(0,0,0,0.2)_30%,black_95%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_60%_at_30%_60%,rgba(10,24,28,0.65),transparent_80%)]" aria-hidden />
        {/* Calm the lines behind the wordmark (top left) and the footer line (bottom left). */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(45%_18%_at_12%_7%,rgba(10,24,28,0.75),transparent_100%),radial-gradient(55%_12%_at_18%_96%,rgba(10,24,28,0.7),transparent_100%)]" aria-hidden />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-2 bg-volt-500" aria-hidden />
        <div className="relative"><Brand subtitle="Imperial College of Engineering" inverted /></div>
        <div className="stagger relative">
          <p className="text-balance font-display text-5xl font-semibold leading-[1.05] tracking-[-0.01em] text-white">{title}</p>
          <ul className="stagger mt-8 space-y-3">
            {highlights.map((h) => (
              <li key={h} className="flex items-start gap-3 text-white"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-volt-400" aria-hidden />{h}</li>
            ))}
          </ul>
        </div>
        <p className="relative hud-label !text-[10.5px] !text-indigo-200">© {new Date().getFullYear()} Department of CSE · Imperial College of Engineering</p>
      </aside>

      <main className="flex flex-col bg-white px-4 py-8 sm:px-8">
        {/* Phones: the artwork as a band across the top. */}
        <div className="on-dark relative -mx-4 -mt-8 h-40 overflow-hidden bg-[radial-gradient(120%_120%_at_80%_0%,#1f4750,#0d1f24)] sm:-mx-8 lg:hidden">
          <Artwork tone="dark" intensity="bold" className="absolute inset-0 [mask-image:linear-gradient(90deg,rgba(0,0,0,0.25)_10%,black_75%)]" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-volt-500" aria-hidden />
          <div className="absolute inset-x-4 top-5 flex items-start justify-between gap-3 sm:inset-x-8">
            <Brand subtitle="Department of CSE" inverted />
            <Link href="/" className="inline-flex shrink-0 items-center gap-1.5 pt-1 text-sm font-medium text-indigo-50 hover:text-white">
              <ArrowLeft className="size-4" aria-hidden /> Home
            </Link>
          </div>
        </div>
        <div className="hidden items-center justify-between lg:flex">
          <Link href="/" className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900">
            <ArrowLeft className="size-4" aria-hidden /> Home
          </Link>
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 animate-page-in flex-col py-10 max-lg:pt-8 lg:justify-center">
          <h1 className="text-3xl font-semibold text-slate-900">{subtitle}</h1>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 border-t border-slate-100 pt-6 text-center text-sm text-slate-500">{footer}</div>}
        </div>
      </main>
    </div>
  );
}

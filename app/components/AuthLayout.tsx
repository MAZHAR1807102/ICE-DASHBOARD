import Link from 'next/link';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import Brand from './Brand';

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
      <aside className={`relative hidden overflow-hidden bg-gradient-to-br ${accent} p-12 lg:flex lg:flex-col lg:justify-between`}>
        {/* Flight-deck panel: light dot grid, a hazard-striped band across it, and small labels. */}
        <div className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(rgba(255,255,255,0.14)_1px,transparent_1.2px)] [background-size:16px_16px]" aria-hidden />
        <div className="pointer-events-none absolute -right-24 bottom-44 w-[150%] -rotate-[9deg]" aria-hidden>
          <div className="hud-stripes h-10 animate-drift opacity-90 shadow-2xl" />
        </div>
        <div className="pointer-events-none absolute right-12 top-12 text-right" aria-hidden>
          <p className="hud-label !text-indigo-200">Access node</p>
          <p className="mt-1 font-display text-5xl font-semibold text-white/90">CSE</p>
        </div>
        <div className="pointer-events-none absolute inset-y-0 right-0 w-2 bg-volt-500" aria-hidden />
        <Brand subtitle="Department of CSE" inverted />
        <div className="stagger relative">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-200"><span className="size-2 bg-volt-500" aria-hidden />Imperial College of Engineering</p>
          <h2 className="mt-4 text-5xl font-semibold leading-[1.05] text-white">{title}</h2>
          <ul className="stagger mt-8 space-y-3">
            {highlights.map((h) => (
              <li key={h} className="flex items-start gap-3 text-indigo-50"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-volt-400" aria-hidden />{h}</li>
            ))}
          </ul>
        </div>
        <p className="relative hud-label !text-indigo-200">© {new Date().getFullYear()} Department of CSE // Secure sign-in</p>
      </aside>

      <main className="flex flex-col bg-white px-4 py-8 sm:px-8">
        <div className="flex items-center justify-between">
          <div className="lg:hidden"><Brand subtitle="Department of CSE" /></div>
          <Link href="/" className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900">
            <ArrowLeft className="size-4" aria-hidden /> Home
          </Link>
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 animate-page-in flex-col justify-center py-10">
          <p className="hud-label mb-2 flex items-center gap-2"><span className="size-2 bg-volt-500 ring-1 ring-indigo-600" aria-hidden />Sign in</p>
          <h1 className="text-3xl font-semibold text-slate-900">{subtitle}</h1>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 border-t border-slate-100 pt-6 text-center text-sm text-slate-500">{footer}</div>}
        </div>
      </main>
    </div>
  );
}

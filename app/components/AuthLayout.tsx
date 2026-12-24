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
      <aside className={`relative hidden overflow-hidden bg-gradient-to-br ${accent} p-12 lg:flex lg:flex-col lg:justify-between`}>
        {/* A living artwork: drifting lines that follow the pointer, darkened behind the text. */}
        <Artwork tone="dark" intensity="bold" className="absolute inset-0 animate-[fade-in_2s_var(--ease-out)_both] [mask-image:radial-gradient(75%_42%_at_35%_58%,rgba(0,0,0,0.2)_30%,black_95%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_60%_at_30%_60%,rgba(10,24,28,0.65),transparent_80%)]" aria-hidden />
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
              <li key={h} className="flex items-start gap-3 text-white"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-volt-400" aria-hidden />{h}</li>
            ))}
          </ul>
        </div>
        <p className="relative hud-label !text-indigo-200">© {new Date().getFullYear()} Department of CSE // Secure sign-in</p>
      </aside>

      <main className="flex flex-col bg-white px-4 py-8 sm:px-8">
        {/* Phones: the artwork as a band across the top. */}
        <div className="relative -mx-4 -mt-8 mb-2 h-40 overflow-hidden bg-[radial-gradient(120%_120%_at_80%_0%,#1f4750,#0d1f24)] sm:-mx-8 lg:hidden">
          <Artwork tone="dark" intensity="bold" className="absolute inset-0 [mask-image:linear-gradient(90deg,rgba(0,0,0,0.25)_10%,black_75%)]" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-volt-500" aria-hidden />
          <div className="absolute left-4 top-5 sm:left-8"><Brand subtitle="Department of CSE" inverted /></div>
        </div>
        <div className="flex items-center justify-between">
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

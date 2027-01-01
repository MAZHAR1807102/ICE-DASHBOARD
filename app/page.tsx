import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, BookOpenCheck, ClipboardEdit, GraduationCap, ReceiptText, ShieldCheck, UserRound } from 'lucide-react';
import Brand from './components/Brand';
import Artwork from './components/Artwork';
import { HELP_EMAIL } from '../utils/contact';
import { createClient } from '../utils/supabase-server';
import { FACULTY_ROLES, ROLE_HOME, roleFromMetadata } from '../utils/auth';

const PORTALS = [
  {
    href: '/student-login',
    no: '01',
    title: 'Student Portal',
    description: 'Results and CGPA, CT marks, attendance, fees, notices and online tests.',
    action: 'Sign in with RU ID',
    icon: UserRound,
  },
  {
    href: '/teacher-login',
    no: '02',
    title: 'Course Teachers',
    description: 'Entering CT marks for a course you teach? Start here, even if you also hold an office role.',
    action: 'Get an emailed link',
    icon: ClipboardEdit,
  },
  {
    href: '/login',
    no: '03',
    title: 'Faculty Portal',
    description: 'Office work: head of department, finance, academic coordinator, exam office and advisors.',
    action: 'Sign in with department email',
    icon: ShieldCheck,
  },
];

const FEATURES = [
  { icon: GraduationCap, title: 'Results & CGPA', body: 'Grades appear as soon as the exam office publishes them, with your CGPA by semester.' },
  { icon: BookOpenCheck, title: 'Attendance & CT marks', body: 'Each teacher enters their own course. To sit the exam you need 60% attendance and no dues, or the academic coordinator’s approval.' },
  { icon: ReceiptText, title: 'Fees & receipts', body: 'Every bill and payment recorded, with a receipt for each.' },
];

// Who is visiting: a signed-in visitor gets a way straight back to their portal.
// Any failure (no cookie, network down) just shows the page signed out.
async function signedInVisitor() {
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    const meta = data?.claims?.app_metadata as { name?: unknown } | undefined;
    const role = roleFromMetadata(meta);
    if (!role) return null;
    const door = role === 'student' ? '/student-login' : role === 'teacher' ? '/teacher-login' : '/login';
    const place = role === 'student' ? 'your Student Portal' : role === 'teacher' ? 'your courses' : 'the Faculty Portal';
    const name = typeof meta?.name === 'string' && meta.name.trim() ? meta.name.trim() : null;
    return { door, place, name, home: ROLE_HOME[role], faculty: FACULTY_ROLES.includes(role) };
  } catch {
    return null;
  }
}

// The front door: a full-screen living artwork (drifting lines that follow the pointer) on deep ink,
// the headline over it, and the three portals as glass panels.
export default async function Home() {
  const visitor = await signedInVisitor();
  return (
    <div className="min-h-screen bg-white">
      <div className="on-dark relative isolate flex min-h-[min(calc(100svh-6rem),880px)] flex-col overflow-hidden bg-[#0d1f24]">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(120%_80%_at_70%_20%,#1f4750_0%,#122a30_45%,#0a181c_100%)]" aria-hidden />
        <Artwork tone="dark" intensity="bold" className="absolute inset-0 -z-10 animate-[fade-in_2.4s_var(--ease-out)_both] [mask-image:linear-gradient(90deg,rgba(0,0,0,0.22)_0%,rgba(0,0,0,0.3)_45%,black_80%)] max-md:[mask-image:linear-gradient(180deg,rgba(0,0,0,0.25)_0%,rgba(0,0,0,0.3)_22%,rgba(0,0,0,0.7)_32%,rgba(0,0,0,0.7)_84%,rgba(0,0,0,0.28)_91%,rgba(0,0,0,0.28)_100%)]" />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_28%_48%,rgba(10,24,28,0.7),transparent_80%)]" aria-hidden />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-1.5 bg-volt-500" aria-hidden />

        <header className="relative mx-auto flex h-20 w-full max-w-6xl short:h-16 items-center justify-between px-4 sm:px-6">
          <Brand inverted mark={false} />
          <Link href={visitor?.faculty ? visitor.home : '/login'} className="hidden text-sm font-medium text-indigo-50 transition-colors hover:text-white sm:block">{visitor?.faculty ? 'Faculty Portal' : 'Faculty sign in'}</Link>
        </header>

        <section className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pb-14 pt-6 sm:px-6 sm:pt-8 short:pb-8 short:pt-1">
          <div className="stagger-rise max-w-3xl">
            <div className="flex items-center gap-4">
              <Image src="/ice-logo.png" alt="" width={186} height={262} priority className="h-14 w-auto drop-shadow-[0_4px_14px_rgba(0,0,0,0.5)] sm:h-16 short:h-12" />
              <div>
                <p className="text-balance font-display text-lg font-semibold uppercase tracking-wide text-white sm:text-2xl">Imperial College of Engineering</p>
                <p className="hud-label mt-1 text-balance !text-[11px] !text-indigo-200">Department of Computer Science &amp; Engineering</p>
              </div>
            </div>
            <h1 className="mt-6 text-[40px] font-semibold leading-[1] tracking-tight text-white sm:text-[56px] short:mt-4 short:text-[48px]">
              One record<br />for CSE.
            </h1>
            <p className="mt-4 max-w-xl short:mt-3 text-pretty text-base text-indigo-50/95 sm:text-lg short:text-base">
              Your results, CT marks, attendance and dues, straight from the department — no visit to the office. Teachers and staff keep it up to date here.
            </p>
          </div>

          {visitor && (
            <p className="mt-8 short:mt-5 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm text-indigo-100/90">
              <span className="min-w-0 break-words">Signed in{visitor.name && <> as <span className="font-semibold text-white">{visitor.name}</span></>}</span>
              <span aria-hidden className="max-sm:hidden">·</span>
              <Link href={visitor.home} className="group inline-flex max-sm:basis-full items-center gap-1.5 font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">
                Continue to {visitor.place} <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
              </Link>
            </p>
          )}

          <div className={`stagger-rise grid grid-cols-1 gap-3 md:grid-cols-3 ${visitor ? 'mt-4' : 'mt-10 short:mt-6'}`}>
            {PORTALS.map(({ href, no, title, description, action, icon: Icon }) => {
              const mine = visitor?.door === href;
              return (
              <Link
                key={href}
                href={mine ? visitor.home : href}
                aria-labelledby={`door-${no} door-${no}-action`}
                aria-describedby={`door-${no}-about`}
                className="group relative flex flex-col overflow-hidden rounded-md bg-[#0d1f24]/75 p-6 short:p-5 ring-1 ring-inset ring-white/20 backdrop-blur-xl transition-all duration-500 ease-[var(--ease-out)] hover:-translate-y-1 hover:bg-[#13292f]/85 hover:ring-white/40 focus-visible:-translate-y-1 focus-visible:bg-[#13292f]/85 focus-visible:ring-white/50 active:translate-y-0 active:scale-[0.99] active:duration-100"
              >
                <span aria-hidden className="absolute inset-x-0 top-0 h-px origin-left scale-x-0 bg-volt-400 transition-transform duration-500 ease-[var(--ease-out)] group-hover:scale-x-100 group-focus-visible:scale-x-100" />
                <span className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-md bg-white/10 text-white ring-1 ring-white/20 transition-colors group-hover:bg-volt-500 group-hover:text-indigo-900 group-focus-visible:bg-volt-500 group-focus-visible:text-indigo-900">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span aria-hidden className="font-display text-sm font-semibold tracking-widest text-indigo-200/80">{no}</span>
                </span>
                <h2 id={`door-${no}`} className="mt-5 short:mt-4 text-xl font-semibold text-white">{title}</h2>
                <p id={`door-${no}-about`} className="mt-1 flex-1 text-pretty text-sm text-indigo-50/90">{description}</p>
                <span id={`door-${no}-action`} className="mt-5 short:mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-white">
                  {mine ? 'Continue' : action} <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1 group-focus-visible:translate-x-1" aria-hidden />
                </span>
              </Link>
              );
            })}
          </div>
          <p className="mt-5 text-sm text-indigo-100/90">
            Can’t sign in?{' '}
            <a href={`mailto:${HELP_EMAIL}`} className="whitespace-nowrap font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">{HELP_EMAIL}</a>
            {' · '}
            <a href="tel:+88041763509" className="whitespace-nowrap font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">041-763509</a>
          </p>
        </section>

        <p className="hud-label relative mx-auto w-full max-w-6xl text-balance px-4 pb-6 !text-[11px] !text-indigo-200/80 sm:px-6">Move the pointer — the current follows you</p>
      </div>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6" aria-labelledby="kept-here">
        <div className="flex items-baseline justify-between gap-4 border-b border-slate-200 pb-3">
          <h2 id="kept-here" className="text-balance text-lg font-semibold text-slate-900 sm:text-xl">Inside the Student Portal</h2>
          <Link href="/student-login" className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-900">
            Student sign in <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, body }) => (
          <div key={title} className="hud-corners hud-still relative py-5 pr-5">
            <Icon className="size-6 text-indigo-600" aria-hidden />
            <h3 className="mt-3 text-lg font-semibold text-slate-900">{title}</h3>
            <p className="mt-1 text-pretty text-sm text-slate-500">{body}</p>
          </div>
        ))}
        </div>
      </section>

      <footer className="border-t border-slate-200 px-4 py-8 text-center text-xs text-slate-500">
        <p>© {new Date().getFullYear()} Department of CSE · Imperial College of Engineering</p>
        <p className="mt-1.5">
          <a href="https://www.imperial.edu.bd" className="hover:text-slate-900 hover:underline">www.imperial.edu.bd</a>
          {' · '}
          <a href={`mailto:${HELP_EMAIL}`} className="hover:text-slate-900 hover:underline">{HELP_EMAIL}</a>
          {' · '}
          <a href="tel:+88041763509" className="whitespace-nowrap hover:text-slate-900 hover:underline">041-763509</a>
        </p>
      </footer>
    </div>
  );
}

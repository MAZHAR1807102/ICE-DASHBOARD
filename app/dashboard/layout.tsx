'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpenCheck, ClipboardCheck, Code2, GraduationCap, LayoutDashboard, ListChecks, UsersRound, Wallet } from 'lucide-react';
import Brand from '../components/Brand';
import UserMenu from '../components/UserMenu';
import { useSessionUser } from '../../utils/useSessionUser';
import { DASHBOARD_ACCESS } from '../../utils/auth';
import { useSlidingHighlight } from '../components/motion';

// Access to /dashboard/* is checked on the server in proxy.ts before this renders,
// and every query is filtered by the database's Row Level Security policies.

const NAV: { href: string; label: string; icon: typeof LayoutDashboard; soon?: boolean }[] = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/dashboard/studAff', label: 'Finance', icon: Wallet },
  { href: '/dashboard/academic', label: 'Academic', icon: BookOpenCheck },
  { href: '/dashboard/exam', label: 'Exams', icon: ClipboardCheck },
  { href: '/dashboard/mcq', label: 'MCQ Exams', icon: ListChecks },
  { href: '/dashboard/judge', label: 'Coding Tests', icon: Code2 },
  // Not built yet (sample data only) — marked so nobody takes it for live records.
  { href: '/dashboard/advisor', label: 'Advisory', icon: UsersRound, soon: true },
  { href: '/dashboard/alumni', label: 'Alumni', icon: GraduationCap },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const user = useSessionUser();
  const role = user?.role;

  // The HOD sees every portal; everyone else sees only their own.
  const links = NAV.filter(({ href }) =>
    role === 'hod' || (href !== '/dashboard' && role !== undefined && (DASHBOARD_ACCESS[href] ?? []).includes(role)),
  );
  const isActive = (href: string) => (href === '/dashboard' ? pathname === href : pathname.startsWith(href));

  // A thin bar runs along the top from the click until the next page is on screen.
  const [going, setGoing] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const loading = going !== null && going !== pathname;
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const nav = (className: string) => (
    <NavLinks className={className} links={links} isActive={isActive} onNavigate={(href) => href !== pathname && setGoing(href)} activeKey={pathname} />
  );

  return (
    <div className="relative min-h-screen bg-slate-50">
      {/* Soft colour behind the page, so the white cards float. */}
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 -z-0 h-[420px] overflow-hidden">
        <div className="absolute -left-32 -top-40 size-[520px] animate-drift rounded-full bg-indigo-200/40 blur-3xl" />
        <div className="absolute -right-24 -top-48 size-[460px] animate-drift-slow rounded-full bg-violet-200/40 blur-3xl" />
      </div>
      <header className={`sticky top-0 z-30 border-b bg-white/75 backdrop-blur-xl transition-[box-shadow,border-color] duration-300 ${scrolled ? 'border-slate-200 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.18)]' : 'border-slate-200/60'}`}>
        <div aria-hidden className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 origin-left bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 ${loading ? 'opacity-100' : 'opacity-0 transition-opacity duration-500'}`} style={loading ? { animation: 'nav-progress 2.5s var(--ease-out) forwards' } : undefined} />
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
          <Brand subtitle="Department of CSE" href={links[0]?.href ?? '/dashboard'} />
          {nav('hidden flex-1 items-center gap-1 lg:flex')}
          <div className="ml-auto lg:ml-0">
            <UserMenu logoutTo="/login" showTeacherLink />
          </div>
        </div>
        {links.length > 1 && (
          nav('scroll-thin flex gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 lg:hidden')
        )}
      </header>
      {/* Keyed by page, so each page glides in when you arrive. */}
      <main key={pathname} className="relative mx-auto max-w-7xl animate-page-in px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  );
}

// The section links; the highlight slides to the one you're on.
function NavLinks({ className, links, isActive, onNavigate, activeKey }: {
  className: string;
  links: typeof NAV;
  isActive: (href: string) => boolean;
  onNavigate: (href: string) => void;
  activeKey: string;
}) {
  const { container, style } = useSlidingHighlight<HTMLElement>(activeKey);
  return (
    <nav ref={container} className={`relative ${className}`}>
      <span aria-hidden className="pointer-events-none absolute left-0 top-0 rounded-lg bg-indigo-50 ring-1 ring-inset ring-indigo-100" style={style} />
      {links.map(({ href, label, icon: Icon, soon }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            data-active={active}
            onNavigate={() => onNavigate(href)}
            className={`group relative flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-300 active:scale-[0.97] ${active ? 'text-indigo-700' : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'}`}
          >
            <Icon className={`size-4 transition-transform duration-500 ease-[var(--ease-spring)] ${active ? 'scale-110' : 'group-hover:-translate-y-0.5'}`} aria-hidden />
            {label}
            {soon && <span className="rounded-full bg-amber-100 px-1.5 py-px text-[10px] font-semibold text-amber-800">Soon</span>}
          </Link>
        );
      })}
    </nav>
  );
}

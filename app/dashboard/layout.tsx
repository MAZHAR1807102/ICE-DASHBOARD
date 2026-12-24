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
import { PageStage } from '../components/PageStage';
import Artwork from '../components/Artwork';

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

  // A thin bar runs along the top from the click until the next page is on screen with its data.
  const [going, setGoing] = useState<string | null>(null);
  const [readyPath, setReadyPath] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const loading = (going !== null && going !== pathname) || readyPath !== pathname;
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
      {/* Flight-deck backdrop: a faint dot grid fading down the page, and a yellow band on the right edge. */}
      <div aria-hidden className="hud-grid pointer-events-none fixed inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_70%)]" />
      <div aria-hidden className="pointer-events-none fixed inset-0 [mask-image:radial-gradient(90%_70%_at_80%_0%,black,transparent_85%)]"><Artwork tone="light" intensity="calm" className="animate-[fade-in_2s_var(--ease-out)_both]" /></div>
      <div aria-hidden className="pointer-events-none fixed inset-y-0 right-0 z-40 hidden w-1.5 bg-volt-500 xl:block" />
      <header className={`sticky top-0 z-30 border-b bg-white/80 backdrop-blur-xl transition-[box-shadow,border-color] duration-300 ${scrolled ? 'border-slate-300 shadow-[0_10px_30px_-16px_rgba(33,63,70,0.4)]' : 'border-slate-300/60'}`}>
        <div aria-hidden className={`pointer-events-none absolute inset-x-0 top-0 h-[3px] origin-left bg-volt-500 ${loading ? 'opacity-100' : 'opacity-0 transition-opacity duration-500'}`} style={loading ? { animation: 'nav-progress 2.5s var(--ease-out) forwards' } : undefined} />
        {/* Wider than the page so the full menu fits; the logo never shrinks. Below 1280px the menu
            moves to the scrolling row underneath. */}
        <div className="mx-auto flex h-16 max-w-[88rem] items-center gap-5 px-4 sm:px-6">
          <div className="shrink-0"><Brand subtitle="Department of CSE" href={links[0]?.href ?? '/dashboard'} /></div>
          {nav('scroll-thin hidden min-w-0 flex-1 items-center gap-0.5 overflow-x-auto xl:flex [&_svg]:max-2xl:hidden [scrollbar-width:none]')}
          <div className="ml-auto shrink-0 xl:ml-0">
            <UserMenu logoutTo="/login" showTeacherLink />
          </div>
        </div>
        {links.length > 1 && (
          nav('scroll-thin flex gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 xl:hidden')
        )}
      </header>
      {/* Each page waits for its first data, then glides in once (see PageStage). */}
      <main className="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <PageStage key={pathname} onShown={() => setReadyPath(pathname)}>{children}</PageStage>
      </main>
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
      <span aria-hidden className="pointer-events-none absolute left-0 top-0 rounded-md bg-slate-100 shadow-[inset_0_-3px_0_var(--volt)]" style={style} />
      {links.map(({ href, label, icon: Icon, soon }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            data-active={active}
            onNavigate={() => onNavigate(href)}
            className={`group relative flex items-center gap-2 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition-colors duration-300 active:scale-[0.97] ${active ? 'font-semibold text-indigo-700' : 'text-slate-600 hover:bg-slate-100/60 hover:text-slate-900'}`}
          >
            <Icon className={`size-4 transition-transform duration-500 ease-[var(--ease-spring)] ${active ? 'scale-110' : 'group-hover:-translate-y-0.5'}`} aria-hidden />
            {label}
            {soon && <span className="rounded-sm bg-volt-500 px-1.5 py-px text-[9px] font-bold uppercase tracking-wider text-indigo-900">Soon</span>}
          </Link>
        );
      })}
    </nav>
  );
}

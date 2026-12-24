'use client';

import { useState } from 'react';
import { AnimatedNumber, useSlidingHighlight } from '../../components/motion';
import Artwork from '../../components/Artwork';
import { MIN_ATTENDANCE_PERCENT, attendanceRecorded, studentExamStatus } from '../../../utils/eligibility';
import { academicStanding } from '../../../utils/grades';
import { DEGREE_CREDITS, isActive, totalDue } from '../../../utils/types';
import type { Profile } from '../../../utils/profile';
import OverviewTab from './OverviewTab';
import CoursesTab from './CoursesTab';
import ResultsTab from './ResultsTab';
import PaymentsTab from './PaymentsTab';
import NoticesList from './NoticesList';
import { Card, taka } from './ui';

type Tab = 'overview' | 'courses' | 'results' | 'tests' | 'payments' | 'notices';
const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'courses', label: 'Courses & CT' },
  { id: 'results', label: 'Results' },
  { id: 'tests', label: 'Online tests' },
  { id: 'payments', label: 'Payments' },
  { id: 'notices', label: 'Notices' },
];

function Stat({ label, value, sub, tone = 'text-slate-900' }: { label: string; value: string; sub: string; tone?: string }) {
  return (
    <div className="hud-corners group relative overflow-hidden rounded-md bg-white px-4 py-3.5 ring-1 ring-white/40 transition-transform duration-300 ease-[var(--ease-out)] hover:-translate-y-0.5">
      <span aria-hidden className="absolute left-0 top-3.5 h-6 w-1 origin-top scale-y-0 bg-volt-500 transition-transform duration-300 group-hover:scale-y-100" />
      <p className="hud-label">{label}</p>
      <p className={`mt-0.5 font-display text-3xl font-semibold tabular-nums ${tone}`}><AnimatedNumber value={value} /></p>
      <p className="truncate text-xs text-slate-500">{sub}</p>
    </div>
  );
}

// The student portal below the top bar. Staff see the same view through "View as student".
// `onlineTests`: the student's own MCQ exams and coding tests (their portal only, not "View as student").
export default function ProfileView({ profile, onlineTests }: { profile: Profile; onlineTests?: React.ReactNode }) {
  const [tab, setTab] = useState<Tab>('overview');
  const { container: tabsBar, style: tabsLine } = useSlidingHighlight<HTMLDivElement>(tab);
  const { student, courses, results, transactions, notices } = profile;
  const standing = academicStanding(results, profile.opening);
  const hasStanding = standing.creditsCounted > 0;
  const due = totalDue(student);
  const attendance = student.attendance_percentage || 0;
  const recorded = attendanceRecorded(student.attendance_percentage, Object.values(profile.marks).map((m) => m?.course_attendance));
  const status = studentExamStatus({ ...student, total_due: due }, recorded);
  const creditsInProgress = courses.reduce((sum, c) => sum + Number(c.credit), 0);
  const initials = student.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  return (
    <>
      {/* PROFILE HERO */}
      {/* Like a boarding pass: ink panel, dot grid, a hazard-striped band, a yellow edge, small labels. */}
      <div className="relative overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-700">
        <Artwork tone="dark" intensity="bold" className="absolute inset-0 animate-[fade-in_2s_var(--ease-out)_both] [mask-image:linear-gradient(90deg,rgba(0,0,0,0.2)_0%,rgba(0,0,0,0.3)_50%,black_90%)]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(13,31,36,0.7),transparent_75%)]" />
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-1.5 bg-volt-500" />
        <div className="relative max-w-6xl mx-auto px-4 pt-8 pb-6">
          <p className="hud-label mb-4 flex items-center gap-2 !text-indigo-200"><span className="size-2 bg-volt-500" aria-hidden />Student record // Dept. of CSE</p>
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-md bg-white/10 font-display text-3xl font-semibold text-white ring-1 ring-white/30">
              {initials}
              <span aria-hidden className="absolute -right-1 -top-1 size-3 bg-volt-500 ring-2 ring-indigo-600" />
            </div>
            <div className="min-w-0 flex-1 text-white">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-3xl sm:text-4xl font-semibold">{student.name}</h1>
                <span className={`rounded-sm px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${status === 'eligible' ? 'bg-emerald-400/90 text-emerald-950' : status === 'blocked' ? 'bg-rose-400/90 text-rose-950' : 'bg-white/85 text-indigo-900'}`}>
                  {status === 'eligible' ? '● Exam eligible' : status === 'blocked' ? '● Exam blocked' : '● Attendance is not published yet'}
                </span>
              </div>
              <dl className="mt-3 flex flex-wrap gap-x-7 gap-y-2 text-white">
                <div><dt className="hud-label !text-indigo-200">RU ID</dt><dd className="font-display text-lg font-semibold tabular-nums">{student.ru_id || '—'}</dd></div>
                <div><dt className="hud-label !text-indigo-200">College ID</dt><dd className="font-display text-lg font-semibold tabular-nums">{student.college_id}</dd></div>
                {isActive(student)
                  ? <div><dt className="hud-label !text-indigo-200">Semester</dt><dd className="font-display text-lg font-semibold">{student.semester}</dd></div>
                  : <div><dt className="hud-label !text-indigo-200">Status</dt><dd className="font-display text-lg font-semibold">Graduated{student.graduated_at ? ` ${new Date(student.graduated_at).getFullYear()}` : ''}</dd></div>}
                <div><dt className="hud-label !text-indigo-200">Advisor</dt><dd className="font-display text-lg font-semibold">{student.advisor || 'Not assigned'}</dd></div>
              </dl>
              {(student.student_contact || student.guardian_contact) && (
                <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-xs text-indigo-200">
                  {student.student_contact && <span>📱 {student.student_contact}</span>}
                  {student.guardian_contact && <span>Guardian: {student.guardian_contact}</span>}
                </div>
              )}
            </div>
          </div>

          <div className="stagger mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Stat label="CGPA" value={hasStanding ? standing.cgpa.toFixed(2) : '—'} sub={hasStanding ? `Running, through semester ${Math.max(profile.opening?.through_semester ?? 0, ...results.map((r) => r.semester))}` : 'No results yet'} />
            <Stat label="Credits earned" value={`${standing.creditsEarned} / ${DEGREE_CREDITS}`} sub={`${creditsInProgress} in progress this semester`} />
            {recorded ? (
              <Stat
                label="Attendance"
                value={`${attendance}%`}
                sub={attendance >= MIN_ATTENDANCE_PERCENT ? `Above the ${MIN_ATTENDANCE_PERCENT}% minimum` : `Below the ${MIN_ATTENDANCE_PERCENT}% minimum`}
                tone={attendance >= MIN_ATTENDANCE_PERCENT ? 'text-emerald-600' : 'text-rose-600'}
              />
            ) : (
              <Stat label="Attendance" value="—" sub="Not published yet" tone="text-slate-400" />
            )}
            <Stat label="Fees due" value={taka(due)} sub={due > 0 ? 'Outstanding balance' : 'All clear'} tone={due > 0 ? 'text-rose-600' : 'text-emerald-600'} />
          </div>
        </div>
      </div>

      {/* TABS */}
      <nav className="sticky top-0 z-20 bg-white/85 backdrop-blur-xl border-b border-slate-300/60">
        <div ref={tabsBar} className="relative max-w-6xl mx-auto px-4 flex gap-1 overflow-x-auto" role="tablist">
          {/* The underline slides to the chosen tab. */}
          <span aria-hidden className="pointer-events-none absolute left-0 top-0 bg-slate-100/70 shadow-[inset_0_-3px_0_var(--volt)]" style={tabsLine} />
          {TABS.filter((t) => t.id !== 'tests' || onlineTests).map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              data-active={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`relative whitespace-nowrap px-4 py-3.5 text-sm font-semibold transition-colors duration-300 active:scale-[0.97] ${tab === t.id ? 'text-indigo-700' : 'text-slate-500 hover:text-slate-800'}`}
            >
              {t.label}
              {t.id === 'notices' && notices.length > 0 && <span className="ml-1.5 rounded-sm bg-volt-500 px-1.5 text-[11px] font-bold text-indigo-900">{notices.length}</span>}
            </button>
          ))}
        </div>
      </nav>

      <main key={tab} className="max-w-6xl mx-auto px-4 py-6 animate-page-in">
        {tab === 'overview' && <OverviewTab profile={profile} onOpen={setTab} />}
        {tab === 'courses' && <CoursesTab semester={student.semester} courses={courses} marks={profile.marks} />}
        {tab === 'results' && <ResultsTab results={results} official={profile.official} opening={profile.opening} />}
        {tab === 'tests' && onlineTests}
        {tab === 'payments' && <PaymentsTab student={student} transactions={transactions} />}
        {tab === 'notices' && <Card title="Department notices"><NoticesList notices={notices} /></Card>}
      </main>
    </>
  );
}

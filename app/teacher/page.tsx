'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../utils/supabase';
import Brand from '../components/Brand';
import UserMenu from '../components/UserMenu';
import { useSessionUser } from '../../utils/useSessionUser';
import { ClipboardEdit, Code2 } from 'lucide-react';
import { EmptyState, Tabs, Skeleton } from '../components/ui';
import JudgeManager from '../components/judge/JudgeManager';
import GradeCalculatorButton from '../components/GradeCalculator';
import MarksSheet, { type TeacherCourse } from './_components/MarksSheet';
import Artwork from '../components/Artwork';

const savedLabel = (iso: string | null) =>
  iso ? `Saved ${new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}` : 'Not submitted';

export default function TeacherPortal() {
  const user = useSessionUser();
  const [courses, setCourses] = useState<TeacherCourse[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState<'marks' | 'judge'>('marks');

  const loadCourses = useCallback(() =>
    supabase.rpc('teacher_courses').then(({ data }) => {
      const list = (data ?? []) as TeacherCourse[];
      setCourses(list);
      setSelectedId((current) => current ?? (list.length === 1 ? list[0].id : null));
    }), []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const selected = courses?.find((c) => c.id === selectedId);

  return (
    <div className="relative min-h-screen bg-slate-50 text-slate-800">
      {/* Flight-deck backdrop, as on the dashboard: faint dot grid and a yellow band on the right edge. */}
      <div aria-hidden className="hud-grid pointer-events-none fixed inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_70%)]" />
      <div aria-hidden className="pointer-events-none fixed inset-0 [mask-image:radial-gradient(90%_70%_at_80%_0%,black,transparent_85%)]"><Artwork tone="light" intensity="calm" className="animate-[fade-in_2s_var(--ease-out)_both]" /></div>
      <div aria-hidden className="pointer-events-none fixed inset-y-0 right-0 z-40 hidden w-1.5 bg-volt-500 xl:block" />
      <header className="sticky top-0 z-30 border-b border-slate-300/60 bg-white/80 backdrop-blur-xl">
        <div aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-volt-500" />
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Brand subtitle="Teacher portal" href="/teacher" />
          <div className="flex items-center gap-2">
            <GradeCalculatorButton size="sm" compact />
            <UserMenu logoutTo="/teacher-login" />
          </div>
        </div>
      </header>

      <div className="relative mx-auto max-w-6xl px-4 pt-6">
        <div className="mb-4 flex items-center gap-3" aria-hidden>
          <span className="size-2.5 bg-volt-500 ring-1 ring-indigo-600" />
          <span className="hud-label">Teacher portal // Dept. of CSE</span>
          <span className="h-px flex-1 bg-slate-300/80" />
        </div>
        <Tabs tabs={[{ id: 'marks', label: 'CT marks', icon: ClipboardEdit }, { id: 'judge', label: 'Coding tests', icon: Code2 }]} value={view} onChange={setView} />
      </div>

      {view === 'judge' ? (
        <main key="judge" className="relative mx-auto max-w-6xl animate-page-in px-4 py-5"><JudgeManager /></main>
      ) : (
      <main key="marks" className="relative max-w-6xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-[18rem_1fr] gap-5 items-start animate-page-in">
        <aside className="stagger space-y-2">
          <h1 className="hud-label mb-2 flex items-center gap-2 px-1 !text-[10.5px]"><span className="size-2 bg-volt-500 ring-1 ring-indigo-600" aria-hidden />My courses</h1>
          {courses === null && [0, 1, 2].map((i) => (
            <div key={i} className="space-y-2 rounded-md bg-white p-4 ring-1 ring-slate-300/70" style={{ opacity: 1 - i * 0.2 }} role="status" aria-label="Loading">
              <Skeleton className="h-3 w-20" /><Skeleton className="h-4 w-44" /><Skeleton className="h-3 w-32" />
            </div>
          ))}
          {courses?.length === 0 && (
            <div className="hud-corners bg-white rounded-md ring-1 ring-slate-300/70 p-4 text-sm text-slate-600">
              No courses are assigned to <b>{user?.email}</b> yet. Ask the academic office to add you as the course teacher.
            </div>
          )}
          {courses?.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedId(c.id)}
              className={`hud-corners group relative w-full overflow-hidden text-left rounded-md p-4 ring-1 ring-inset transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-16px_rgba(33,63,70,0.45)] active:scale-[0.98] ${c.id === selectedId ? 'bg-white ring-indigo-600 shadow-[inset_4px_0_0_var(--volt)]' : 'bg-white ring-slate-300/70 hover:ring-indigo-600/50'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-semibold tracking-wide text-indigo-600">{c.course_code}</span>
                <span className={`text-[10px] font-bold uppercase tracking-wide rounded-sm px-2 py-0.5 ${c.ct_saved_at ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{savedLabel(c.ct_saved_at)}</span>
              </div>
              <p className="font-display text-[17px] font-semibold text-slate-900 leading-snug mt-1">{c.course_name}</p>
              <p className="text-xs text-slate-500 mt-1">Semester {c.semester} · {c.credit} cr · {c.credit === 2 ? 3 : 4} CTs · {c.student_count} students</p>
            </button>
          ))}
        </aside>

        <section className="hud-corners bg-white rounded-2xl ring-1 ring-slate-300/70 shadow-[0_1px_0_rgba(33,63,70,0.05)] overflow-hidden min-h-64">
          {selected ? (
            <MarksSheet key={selected.id} course={selected} onSaved={loadCourses} />
          ) : (
            <EmptyState icon={ClipboardEdit} title="Choose a course" body="Pick one of your courses to enter CT marks." />
          )}
        </section>
      </main>
      )}
    </div>
  );
}

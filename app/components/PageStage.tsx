'use client';

// Smooth page changes: a new page stays hidden (keeping its place) until its first data is in, then
// glides in once — instead of animating in empty and having numbers and tables pop in afterwards.
// If the data takes longer than HOLD_MS the page shows anyway, with skeletons where data will go.
//
// A page that loads data calls usePageHold(loading). Pages that don't call it show at once.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Skeleton } from './ui';

const HOLD_MS = 700;

type Stage = { hold: () => () => void };
const StageContext = createContext<Stage | null>(null);

/** Keeps the page hidden while `loading` is true (at most HOLD_MS). */
export function usePageHold(loading: boolean) {
  const stage = useContext(StageContext);
  // A layout effect runs before the stage's own effect decides whether to show the page.
  useLayoutEffect(() => (loading && stage ? stage.hold() : undefined), [loading, stage]);
}

export function PageStage({ children, onShown, className = '' }: { children: React.ReactNode; onShown?: () => void; className?: string }) {
  const [shown, setShown] = useState(false);
  const holds = useRef(0);
  const settled = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shownCallback = useRef(onShown);
  useEffect(() => { shownCallback.current = onShown; });

  const show = useCallback(() => {
    if (settled.current) return;
    settled.current = true;
    if (timer.current) clearTimeout(timer.current);
    setShown(true);
    shownCallback.current?.();
  }, []);

  const hold = useCallback(() => {
    holds.current += 1;
    let released = false;
    return () => {
      if (released) return;
      released = true;
      holds.current -= 1;
      // Let the data render for a frame before revealing, so the page appears complete.
      if (holds.current === 0) requestAnimationFrame(() => { if (holds.current === 0) show(); });
    };
  }, [show]);

  useEffect(() => {
    if (holds.current === 0) { show(); return; }
    timer.current = setTimeout(show, HOLD_MS);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [show]);

  return (
    <StageContext.Provider value={{ hold }}>
      <div className={`${className} ${shown ? 'animate-page-in' : 'pointer-events-none opacity-0'}`} aria-busy={!shown}>{children}</div>
    </StageContext.Provider>
  );
}

/** Placeholder rows for a table or list while it loads. */
export function SkeletonRows({ rows = 6, className = '' }: { rows?: number; className?: string }) {
  return (
    <div className={`divide-y divide-slate-100 ${className}`} aria-label="Loading" role="status">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3.5" style={{ opacity: 1 - i * 0.12 }}>
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="hidden h-6 w-16 sm:block" />
        </div>
      ))}
    </div>
  );
}

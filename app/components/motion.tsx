'use client';

// The moving parts of the design kit: numbers that count up, and tabs whose highlight slides.
import { useLayoutEffect, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';

const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ');

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// "৳12,345", "86%", 42 → counts up to the number, keeping what is around it ("৳", "%", commas, decimals).
// Anything else ("—", "A+", text) is shown as it is.
const NUMBER = /^([^\d-]*)(-?[\d,]*\d(?:\.\d+)?)(.*)$/;

export function AnimatedNumber({ value, duration = 900 }: { value: React.ReactNode; duration?: number }) {
  const text = typeof value === 'number' ? String(value) : typeof value === 'string' ? value : null;
  const match = text !== null ? NUMBER.exec(text) : null;
  const target = match ? Number(match[2].replace(/,/g, '')) : null;
  const span = useRef<HTMLSpanElement>(null);
  const from = useRef(0);
  const [prefix, digits, suffix] = match ? [match[1], match[2], match[3]] : ['', '', ''];

  // Writes the frames straight into the text (no re-render per frame). A layout effect, so the first
  // frame already shows the starting number rather than a flash of the final one.
  useLayoutEffect(() => {
    const el = span.current;
    if (!el || target === null || !Number.isFinite(target)) return;
    const decimals = digits.split('.')[1]?.length ?? 0;
    const format = (n: number) => prefix + n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: digits.includes(',') }) + suffix;
    const begin = from.current;
    from.current = target;
    if (reducedMotion() || begin === target) { el.textContent = format(target); return; }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t); // fast, then settles
      el.textContent = format(begin + (target - begin) * eased);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    el.textContent = format(begin);
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); el.textContent = format(target); };
  }, [target, duration, prefix, digits, suffix]);

  if (!match || target === null) return <>{value}</>;
  return <span ref={span}>{text}</span>;
}

// Keeps an absolutely positioned highlight over the active item of a row of buttons or links.
export function useSlidingHighlight<T extends HTMLElement>(activeKey: string | undefined) {
  const container = useRef<T>(null);
  const [box, setBox] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const [ready, setReady] = useState(false); // no slide on first paint: it just appears in place

  useLayoutEffect(() => {
    const el = container.current;
    if (!el) return;
    const measure = () => {
      const active = el.querySelector<HTMLElement>('[data-active="true"]');
      setBox(active ? { left: active.offsetLeft, top: active.offsetTop, width: active.offsetWidth, height: active.offsetHeight } : null);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.querySelectorAll('[data-active]').forEach((child) => observer.observe(child));
    const id = requestAnimationFrame(() => setReady(true));
    return () => { observer.disconnect(); cancelAnimationFrame(id); };
  }, [activeKey]);

  const style: React.CSSProperties | undefined = box
    ? { transform: `translate(${box.left}px, ${box.top}px)`, width: box.width, height: box.height, transition: ready ? 'transform 420ms var(--ease-spring), width 420ms var(--ease-spring), height 300ms var(--ease-out)' : 'none' }
    : { opacity: 0 };
  return { container, style };
}

export function Tabs<T extends string>({ tabs, value, onChange }: {
  tabs: { id: T; label: string; icon?: LucideIcon; count?: number }[];
  value: T;
  onChange: (id: T) => void;
}) {
  const { container, style } = useSlidingHighlight<HTMLDivElement>(value);
  return (
    <div className="scroll-thin -mx-1 overflow-x-auto px-1" role="tablist">
      <div ref={container} className="relative inline-flex min-w-full gap-1 rounded-lg bg-white p-1 ring-1 ring-inset ring-slate-300/70 sm:min-w-0">
        <span aria-hidden className="pointer-events-none absolute left-0 top-0 rounded-md bg-indigo-600 shadow-[inset_0_-2px_0_var(--volt)]" style={style} />
        {tabs.map(({ id, label, icon: Icon, count }) => (
          <button
            key={id}
            role="tab"
            aria-selected={value === id}
            data-active={value === id}
            onClick={() => onChange(id)}
            className={cx(
              'relative flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors duration-300 active:scale-[0.97] sm:flex-none',
              value === id ? 'text-white' : 'text-slate-500 hover:text-slate-800',
            )}
          >
            {Icon && <Icon className={cx('size-4 transition-transform duration-300', value === id && 'scale-110 text-volt-400')} aria-hidden />}
            {label}
            {count !== undefined && count > 0 && <span className={cx('rounded-sm px-1.5 text-[11px] transition-colors', value === id ? 'bg-volt-500 font-bold text-indigo-900' : 'bg-slate-100 text-slate-600')}>{count}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

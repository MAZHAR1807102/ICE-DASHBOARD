'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

const WIDTHS = { sm: 'sm:max-w-sm', md: 'sm:max-w-md', lg: 'sm:max-w-lg', xl: 'sm:max-w-3xl', full: 'sm:max-w-6xl' };
const EXIT_MS = 190;

// Bottom sheet on phones, centred dialog on larger screens. Esc or the X closes it, after a short exit
// animation (a click outside does not: many dialogs hold unsaved work). The page behind doesn't scroll while it is open.
// It renders into <body> through a portal: pages glide in with a transform/blur animation, and a
// `fixed` element inside a transformed ancestor is placed relative to that ancestor, not the screen.
export default function Modal({
  title,
  description,
  onClose,
  size = 'md',
  children,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  size?: keyof typeof WIDTHS;
  children: React.ReactNode;
}) {
  const [closing, setClosing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const close = useCallback(() => {
    if (timer.current) return;
    setClosing(true);
    timer.current = setTimeout(onClose, EXIT_MS);
  }, [onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  useEffect(() => {
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  // Dialogs open after a click, so the document exists; the guard only keeps server rendering safe.
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-sm sm:items-center sm:p-4 ${closing ? 'animate-fade-out' : 'animate-fade-in'}`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className={`flex max-h-[92vh] w-full ${WIDTHS[size]} ${closing ? 'dialog-out' : 'dialog-in'} flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl shadow-slate-900/20 ring-1 ring-slate-900/5 sm:rounded-2xl`}>
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-slate-200 sm:hidden" aria-hidden />
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
            {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
          </div>
          <button onClick={close} aria-label="Close" className="-mr-2 rounded-lg p-1.5 text-slate-400 transition-all duration-200 hover:rotate-90 hover:bg-slate-100 hover:text-slate-700 active:scale-90">
            <X className="size-5" />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain p-6">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

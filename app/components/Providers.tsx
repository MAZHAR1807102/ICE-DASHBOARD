'use client';

import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { Button } from './ui';

// ---------- Toasts: non-blocking messages in place of alert() ----------
type ToastTone = 'success' | 'error' | 'info';
type Toast = { id: number; tone: ToastTone; message: string; ms: number; leaving?: boolean };
type ToastApi = { success: (m: string) => void; error: (m: string) => void; info: (m: string) => void };

// ---------- Confirm: a styled replacement for window.confirm() ----------
type ConfirmOptions = { title: string; body?: string; confirmLabel?: string; tone?: 'primary' | 'danger' };

const ToastContext = createContext<ToastApi | null>(null);
const ConfirmContext = createContext<((o: ConfirmOptions) => Promise<boolean>) | null>(null);

export const useToast = () => useContext(ToastContext)!;
export const useConfirm = () => useContext(ConfirmContext)!;

const TOAST_STYLE = {
  success: { icon: CheckCircle2, ring: 'ring-emerald-200', iconClass: 'text-emerald-600 bg-emerald-50', bar: 'bg-emerald-400' },
  error: { icon: XCircle, ring: 'ring-rose-200', iconClass: 'text-rose-600 bg-rose-50', bar: 'bg-rose-400' },
  info: { icon: Info, ring: 'ring-slate-200', iconClass: 'text-indigo-600 bg-indigo-50', bar: 'bg-indigo-400' },
};

export default function Providers({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [dialog, setDialog] = useState<ConfirmOptions | null>(null);
  const [dialogClosing, setDialogClosing] = useState(false);
  const dialogTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);
  const nextId = useRef(0);

  // A toast slides out before it is removed.
  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 220);
  }, []);
  const push = useCallback((tone: ToastTone, message: string) => {
    const id = ++nextId.current;
    const ms = tone === 'error' ? 8000 : 5000;
    setToasts((list) => [...list.slice(-3), { id, tone, message, ms }]);
    setTimeout(() => dismiss(id), ms);
  }, [dismiss]);

  const toastApi = useMemo<ToastApi>(() => ({
    success: (m) => push('success', m),
    error: (m) => push('error', m),
    info: (m) => push('info', m),
  }), [push]);

  const confirm = useCallback((options: ConfirmOptions) => {
    if (dialogTimer.current) clearTimeout(dialogTimer.current); // a new question while the last one fades out
    setDialogClosing(false);
    setDialog(options);
    return new Promise<boolean>((resolve) => { resolver.current = resolve; });
  }, []);
  const close = (ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setDialogClosing(true);
    dialogTimer.current = setTimeout(() => { setDialog(null); setDialogClosing(false); dialogTimer.current = null; }, 180);
  };

  return (
    <ToastContext.Provider value={toastApi}>
      <ConfirmContext.Provider value={confirm}>
        {children}

        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[200] flex flex-col items-center gap-2 p-4 sm:items-end" aria-live="polite">
          {toasts.map((t) => {
            const { icon: Icon, ring, iconClass, bar } = TOAST_STYLE[t.tone];
            return (
              <div key={t.id} className={`pointer-events-auto relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-2xl bg-white/95 p-4 shadow-xl shadow-slate-900/10 ring-1 backdrop-blur ${ring} ${t.leaving ? 'animate-toast-out' : 'animate-toast-in'}`}>
                <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${iconClass}`}><Icon className="size-[18px]" aria-hidden /></span>
                <p className="flex-1 self-center whitespace-pre-line text-sm text-slate-700">{t.message}</p>
                <button onClick={() => dismiss(t.id)} className="rounded-md p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600" aria-label="Dismiss"><X className="size-4" /></button>
                <span aria-hidden className={`absolute inset-x-0 bottom-0 h-0.5 origin-left opacity-70 ${bar}`} style={{ animation: `progress ${t.ms}ms linear forwards` }} />
              </div>
            );
          })}
        </div>

        {dialog && (
          <div className={`fixed inset-0 z-[150] flex items-end justify-center bg-slate-900/40 p-4 backdrop-blur-sm sm:items-center ${dialogClosing ? 'animate-fade-out' : 'animate-fade-in'}`} role="alertdialog" aria-modal="true">
            <div className={`w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl shadow-slate-900/20 ring-1 ring-slate-900/5 ${dialogClosing ? 'animate-pop-out' : 'animate-pop-in'}`}>
              <div className="flex gap-4">
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${dialog.tone === 'danger' ? 'bg-rose-100 text-rose-600' : 'bg-indigo-100 text-indigo-600'}`}>
                  <AlertTriangle className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 className="font-semibold text-slate-900">{dialog.title}</h3>
                  {dialog.body && <p className="mt-1.5 whitespace-pre-line text-sm text-slate-600">{dialog.body}</p>}
                </div>
              </div>
              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button variant="secondary" onClick={() => close(false)}>Cancel</Button>
                <Button variant={dialog.tone === 'danger' ? 'danger' : 'primary'} onClick={() => close(true)} autoFocus>
                  {dialog.confirmLabel ?? 'Confirm'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </ConfirmContext.Provider>
    </ToastContext.Provider>
  );
}

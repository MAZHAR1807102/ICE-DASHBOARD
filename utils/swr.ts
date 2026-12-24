// Remembers the last answer to each read while the app is open, so moving between pages is instant:
// a page gets the remembered data at once, and the fresh data a moment later (stale-while-revalidate).
// Requests for the same key at the same time share one network call.
//
// Only successful answers are kept. Everything is forgotten when the signed-in user changes or signs
// out (sign-out also reloads the page), so nobody sees the previous user's data.
import { supabase } from './supabase';

const store = new Map<string, unknown>();
const inflight = new Map<string, Promise<unknown>>();

let userId: string | null | undefined;
if (typeof window !== 'undefined') {
  supabase.auth.onAuthStateChange((event, session) => {
    const id = session?.user.id ?? null;
    if (event === 'SIGNED_OUT' || (userId !== undefined && id !== userId)) store.clear();
    userId = id;
  });
}

// An answer that failed (a Supabase response with an error, or one of several) is not remembered.
const failed = (value: unknown): boolean =>
  Array.isArray(value) ? value.some(failed) : typeof value === 'object' && value !== null && 'error' in value && Boolean((value as { error: unknown }).error);

/**
 * Calls `onValue` with the remembered answer for `key` straight away (if there is one), then fetches
 * a fresh answer and calls `onValue` again — unless it is the same as what was shown. Returns the
 * fresh answer.
 *
 * Pass `{ cached: false }` when reloading after a change (a save, a delete), so the page never shows
 * the old answer first.
 */
export function swr<T>(key: string, fetcher: () => PromiseLike<T>, onValue: (value: T, fresh: boolean) => void, { cached = true }: { cached?: boolean } = {}): Promise<T> {
  const shown = cached && store.has(key) ? store.get(key) : undefined;
  if (shown !== undefined) onValue(shown as T, false);
  // A reload after a change never shares a request that started before the change.
  let request = cached ? (inflight.get(key) as Promise<T> | undefined) : undefined;
  if (!request) {
    request = Promise.resolve(fetcher())
      .then((value) => {
        if (!failed(value)) store.set(key, value);
        return value;
      })
      .finally(() => inflight.delete(key));
    inflight.set(key, request);
  }
  return request.then((value) => {
    if (shown === undefined || !same(shown, value)) onValue(value, true);
    return value;
  });
}

const same = (a: unknown, b: unknown) => {
  try { return JSON.stringify(a) === JSON.stringify(b); } catch { return false; }
};

/** True when `key` has a remembered answer (the page can show at once). */
export const remembered = (key: string) => store.has(key);

import type { SupabaseClient } from '@supabase/supabase-js';

// Counters for the public forms (supabase/migrations/017_rate_limits.sql). Server-only: needs the
// service-role client. Adds `add` hits to `key` (0 = just look) and returns the hits in the current
// window. If the counter can't be reached (017 not run yet), it returns 0 so nobody is locked out.
export async function rateLimit(admin: SupabaseClient, key: string, windowSeconds: number, add = 1): Promise<number> {
  const { data, error } = await admin.rpc('rate_limit', { p_key: key, p_window_seconds: windowSeconds, p_add: add });
  if (error) {
    console.error('rate limit unavailable (run migration 017):', error.message);
    return 0;
  }
  return typeof data === 'number' ? data : 0;
}

// The visitor's address as Vercel reports it.
export function clientIp(request: Request) {
  return request.headers.get('x-forwarded-for')?.split(',')[0].trim() || request.headers.get('x-real-ip') || 'unknown';
}

// Wrong exam/test passwords: at most this many per network per exam in the window. Generous, since a
// whole classroom may share one address.
export const WRONG_PASSWORD_LIMIT = 20;
export const WRONG_PASSWORD_WINDOW = 10 * 60;

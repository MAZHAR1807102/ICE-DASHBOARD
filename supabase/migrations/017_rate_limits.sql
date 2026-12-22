-- 017: Rate limits for the public forms that need no login:
--   * joining an MCQ exam or a coding test with its password (stops password guessing),
--   * "email me a sign-in link" on /teacher-login (stops flooding teachers and the Gmail quota).
--
-- * rate_limits: one counter per key (e.g. "join:mcq:<exam>:<ip>") in a fixed time window.
-- * rate_limit(key, window_seconds, add): adds `add` hits (0 = just look) and returns the hits in the
--   current window; a window that has run out starts again. Called by the server only (service role).
-- Until this runs, the app works as before without the limits (it logs the missing function).
-- Run after 016. One transaction: if anything fails, nothing changes.

begin;

create table public.rate_limits (
  key          text primary key,
  window_start timestamptz not null default now(),
  hits         integer not null default 0
);
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

create or replace function public.rate_limit(p_key text, p_window_seconds integer, p_add integer default 1)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_hits integer;
begin
  insert into rate_limits as r (key, window_start, hits) values (p_key, now(), greatest(p_add, 0))
  on conflict (key) do update set
    hits = case when r.window_start < now() - make_interval(secs => p_window_seconds)
                then excluded.hits else r.hits + excluded.hits end,
    window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds)
                        then now() else r.window_start end
  returning hits into v_hits;

  -- Now and then, drop counters nobody has touched for a day.
  if random() < 0.01 then
    delete from rate_limits where window_start < now() - interval '1 day';
  end if;
  return v_hits;
end $$;
revoke all on function public.rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.rate_limit(text, integer, integer) to service_role;

commit;

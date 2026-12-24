-- 018: A new semester starts with no attendance — "not published yet" — until teachers enter it.
--
-- * promote_students: everyone moved (promoted, held back or graduated) has the attendance of the
--   semester they leave cleared: the overall figure becomes NULL (was 0) and each course attendance
--   of that semester in ct_marks becomes NULL. CT marks are kept. The old figures are saved in the
--   move's "before", so undo_student_moves puts them back.
-- * Attendance fines skip students whose attendance is not published (NULL) — before, missing
--   attendance counted as 0% and would be fined.
-- * One-time tidy: active students with an overall 0% and no attendance recorded in their current
--   semester's courses get NULL, so they show "not published yet" instead of 0%.
--
-- Run after 017. Runs as one transaction: if any statement fails, nothing is changed.

begin;

alter table public.ct_marks alter column course_attendance drop not null;
alter table public.master_students alter column attendance_percentage drop not null;

-- Course codes are compared without spaces and case, as the app does ("CSE 1111" = "cse1111").
create or replace function public.norm_course_code(p_code text)
returns text language sql immutable as $$ select upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g')) $$;

-- p_moves: [{ "student_id": "…", "action": "promote" | "hold" | "graduate", "reason": "…" }, …]
create or replace function public.promote_students(p_from_semester integer, p_moves jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_batch   uuid := gen_random_uuid();
  v_move    record;
  v_student master_students;
  v_to      integer;
  v_courses jsonb;
  v_counts  jsonb := jsonb_build_object('promote', 0, 'hold', 0, 'graduate', 0, 'skipped', 0);
begin
  if not public.is_faculty('hod', 'academic') then
    raise exception 'Only the academic office can promote students.';
  end if;
  if p_from_semester is null or p_from_semester not between 1 and 8 then
    raise exception 'Choose a semester from 1 to 8.';
  end if;

  for v_move in
    select * from jsonb_to_recordset(coalesce(p_moves, '[]'::jsonb)) as x(student_id uuid, action text, reason text)
  loop
    if v_move.action not in ('promote', 'hold', 'graduate') then
      raise exception 'Unknown action "%".', v_move.action;
    end if;
    if v_move.action = 'promote' and p_from_semester = 8 then
      raise exception 'Semester 8 students graduate or are held back; they cannot be promoted.';
    end if;
    if v_move.action = 'graduate' and p_from_semester <> 8 then
      raise exception 'Only semester 8 students can graduate.';
    end if;

    select * into v_student from master_students where id = v_move.student_id for update;
    if not found or v_student.semester <> p_from_semester or v_student.status <> 'active' then
      v_counts := jsonb_set(v_counts, '{skipped}', to_jsonb((v_counts ->> 'skipped')::int + 1));
      continue;
    end if;

    v_to := case when v_move.action = 'promote' then p_from_semester + 1 else p_from_semester end;

    -- The course attendance of the semester being left, kept so undo can restore it.
    select coalesce(jsonb_object_agg(m.course_code, m.course_attendance), '{}'::jsonb) into v_courses
    from ct_marks m
    where m.student_id = v_student.id
      and m.course_attendance is not null
      and public.norm_course_code(m.course_code) in (select public.norm_course_code(c.course_code) from courses c where c.semester = p_from_semester);

    insert into student_moves (batch_id, student_id, action, from_semester, to_semester, reason, before, moved_by_name)
    values (
      v_batch, v_student.id, v_move.action, p_from_semester, v_to, nullif(trim(coalesce(v_move.reason, '')), ''),
      jsonb_build_object(
        'semester', v_student.semester, 'status', v_student.status,
        'attendance_percentage', v_student.attendance_percentage,
        'course_attendance', v_courses,
        'eligibility_override', v_student.eligibility_override,
        'exam_reg_status', v_student.exam_reg_status
      ),
      public.actor_name()
    );

    update ct_marks set course_attendance = null
    where student_id = v_student.id
      and public.norm_course_code(course_code) in (select public.norm_course_code(c.course_code) from courses c where c.semester = p_from_semester);

    update master_students set
      semester = v_to,
      status = case when v_move.action = 'graduate' then 'graduated' else status end,
      graduated_at = case when v_move.action = 'graduate' then now() else graduated_at end,
      attendance_percentage = null,
      eligibility_override = false,
      exam_reg_status = 'Pending'
    where id = v_student.id;

    v_counts := jsonb_set(v_counts, array[v_move.action], to_jsonb((v_counts ->> v_move.action)::int + 1));
  end loop;

  return v_counts || jsonb_build_object('batch_id', v_batch);
end $$;

-- Puts a batch back, with its attendance. Students moved again since (or edited to another
-- semester) are left alone.
create or replace function public.undo_student_moves(p_batch uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_move     student_moves;
  v_course   record;
  v_restored integer := 0;
  v_skipped  integer := 0;
begin
  if not public.is_faculty('hod', 'academic') then
    raise exception 'Only the academic office can undo a promotion.';
  end if;

  for v_move in select * from student_moves where batch_id = p_batch and undone_at is null for update loop
    if exists (
      select 1 from student_moves later
      where later.student_id = v_move.student_id and later.moved_at > v_move.moved_at and later.undone_at is null
    ) or not exists (
      select 1 from master_students s
      where s.id = v_move.student_id and s.semester = v_move.to_semester
        and s.status = case when v_move.action = 'graduate' then 'graduated' else 'active' end
    ) then
      v_skipped := v_skipped + 1;
      continue;
    end if;

    update master_students set
      semester = (v_move.before ->> 'semester')::integer,
      status = v_move.before ->> 'status',
      graduated_at = case when v_move.action = 'graduate' then null else graduated_at end,
      attendance_percentage = (v_move.before ->> 'attendance_percentage')::integer,
      eligibility_override = (v_move.before ->> 'eligibility_override')::boolean,
      exam_reg_status = v_move.before ->> 'exam_reg_status'
    where id = v_move.student_id;

    -- Course attendance saved at the move (moves made before 018 have none to restore).
    for v_course in select key, value from jsonb_each(coalesce(v_move.before -> 'course_attendance', '{}'::jsonb)) loop
      update ct_marks set course_attendance = (v_course.value #>> '{}')::numeric
      where student_id = v_move.student_id and course_code = v_course.key and course_attendance is null;
    end loop;

    update student_moves set undone_at = now(), undone_by_name = public.actor_name() where id = v_move.id;
    v_restored := v_restored + 1;
  end loop;

  return jsonb_build_object('restored', v_restored, 'skipped', v_skipped);
end $$;

-- Attendance fine for students below the threshold; once per semester. Students whose attendance
-- is not published yet (NULL) are not fined.
create or replace function public.apply_attendance_fines(
  p_student_ids uuid[], p_amount numeric default 1000, p_threshold integer default 60
)
returns json language plpgsql security invoker set search_path = public as $$
declare
  v_candidates integer;
  v_fined integer;
begin
  perform public.require_finance();
  if p_amount <= 0 then
    raise exception 'Fine amount must be positive.';
  end if;

  select count(*) into v_candidates
  from master_students
  where id = any(p_student_ids) and attendance_percentage is not null and attendance_percentage < p_threshold;

  insert into finance_transactions (student_id, category, kind, amount, semester, note)
  select id, 'fine', 'charge', p_amount, semester,
         'Attendance below ' || p_threshold || '% (' || attendance_percentage || '%) — semester ' || semester
  from master_students
  where id = any(p_student_ids) and attendance_percentage is not null and attendance_percentage < p_threshold
  on conflict (student_id, category, semester) where kind = 'charge' and not is_opening do nothing;
  get diagnostics v_fined = row_count;

  return json_build_object('fined', v_fined, 'already_fined', v_candidates - v_fined);
end $$;

-- One-time tidy: 0% with nothing recorded this semester means "not published yet".
update master_students s set attendance_percentage = null
where s.status = 'active'
  and coalesce(s.attendance_percentage, 0) = 0
  and not exists (
    select 1 from ct_marks m
    join courses c on public.norm_course_code(c.course_code) = public.norm_course_code(m.course_code) and c.semester = s.semester
    where m.student_id = s.id and coalesce(m.course_attendance, 0) > 0
  );

commit;

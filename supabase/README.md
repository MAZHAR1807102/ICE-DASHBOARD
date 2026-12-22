# Moving to Supabase Auth + RLS — rollout steps

Do these in order. Steps 1–2 don't affect the live site.

1. **Add the service role key** to `.env.local` (Supabase → Project Settings → API → `service_role`):
   `SUPABASE_SERVICE_ROLE_KEY=...` — server-only; never prefix it with `NEXT_PUBLIC_`.
   Add it to Vercel's environment variables too.
2. **Copy existing logins into Supabase Auth**:
   ```bash
   node --env-file=.env.local scripts/migrate-users-to-auth.mjs --dry-run   # preview
   node --env-file=.env.local scripts/migrate-users-to-auth.mjs
   ```
   Fix anything listed as skipped (missing RU ID, no password, password under 6 characters), then re-run.
3. **Turn off public sign-ups**: Supabase → Authentication → Sign In / Providers → disable "Allow new users to sign up".
4. **Deploy the `secure-auth` branch.**
5. **Immediately run** `migrations/001_enable_rls.sql` in the Supabase SQL editor.
6. **Test**: log in as each role (hod, finance, academic, exam, advisor) and as a student.
7. Once logins are confirmed, run `migrations/002_drop_plaintext_passwords.sql`.

New students: Academic dashboard → roster → **Set Login** creates or resets their portal password.

**Rollback** (before step 7): redeploy the previous commit and run
`alter table <table> disable row level security;` for each table in 001.

---

# Finance ledger (003) — rollout steps

Do this when finance staff aren't entering payments (takes ~5 minutes).

1. Supabase → SQL Editor → run `migrations/003_finance_ledger.sql`.
   It copies every student's current balance into the ledger as an opening entry and
   **checks that every balance is unchanged** — if anything doesn't match, it stops and changes nothing.
2. Right away, deploy the `finance-ledger` branch (merge into `main` and push).
   Between steps 1 and 2 the old finance page can still show balances, but saving payments fails.
3. Test as finance: record a small payment, open **History**, try billing twice (second time bills nobody).

---

# Course results (004)

Safe to run any time — it only adds a new table; nothing existing changes.

1. Supabase → SQL Editor → run `migrations/004_course_results.sql` (choose "Run without RLS" if warned —
   the new table enables RLS itself).
2. Deploy the code.
3. Exam office: Exam dashboard → **📊 Publish Results** → choose semester → Download Template →
   fill the Grade column (A+, A, A-, B+, B, B-, C+, C, D, F) → upload → check the preview → Publish.

CGPA and backlogs on each student update automatically from the latest attempt of every course.

---

# Teacher portal (005)

Safe to run any time — adds two columns to `courses` and three functions; nothing else changes.

1. Supabase → SQL Editor → run `migrations/005_teacher_portal.sql`.
2. Recommended: Supabase → Authentication → **Email** → set "Email OTP Expiration" to `86400`
   (24 hours) so emailed sign-in links stay valid for a day. Teachers can always request a new
   link at `/teacher-login`.
3. Deploy the code.
4. Academic office: Academic → Curriculum & Faculty → make sure each course has the teacher's
   email → pick the semester → **📧 Email CT links to teachers** (or **Send link** on one course).

---

# Official RU result sheets (006)

Safe to run any time — widens `course_results.credit` to two decimals (0.75-credit labs) and adds
the `semester_results` table; existing data is unchanged.

1. Supabase → SQL Editor → run `migrations/006_official_results.sql` ("Run without RLS" if warned).
2. Deploy the code.
3. Exam office: Exams → **Publish Results** → **RU result sheet** → upload the PDF / Excel exactly
   as RU sends it → check the semester and course credits → Publish.
   Scanned (image-only) PDFs can't be read — use the Excel file or a PDF exported from Excel/Word.

---

# Running CGPA (007)

Run **before** deploying the matching code — the exam page reads the new `credits_earned` column.

1. Supabase → SQL Editor → run `migrations/007_cumulative_cgpa.sql`.
2. Deploy the code.

Rules it applies (F = 0.00 matches every GPA on RU's own sheets):
- Every attempt is kept (regular, retake, improvement); for each course the **best** grade counts.
- An F counts as 0.00 until a better attempt replaces it.
- Exams → **Earlier results**: a starting CGPA ("through semester N, X credits, CGPA Y") for
  semesters published before the portal. Uploaded results after semester N are added on top.

---

# Atomic result publishing (008)

Run **before** deploying the matching code — Publish Results calls `publish_results()`.

1. Supabase → SQL Editor → run `migrations/008_publish_results_atomic.sql`.
2. Deploy the code.
3. Re-upload any sheet that failed with "ON CONFLICT DO UPDATE command cannot affect row a second
   time" (the semester 1 improvement sheet): its grades were saved but its official figures weren't.
   Re-uploading the same file replaces the grades and adds the missing figures — no duplicates.

---

# Editing published results (009)

Run **before** deploying the matching code — the editors call the new functions.

1. Supabase → SQL Editor → run `migrations/009_result_editing.sql`.
2. Deploy the code.

Exams → **Results** (on any student): edit a grade / credit / course code / semester, add or delete a
course result, edit or delete the official figures. Every change asks for a reason and is kept in
`result_changes` (who, when, before → after, reason) — nobody can edit or delete that history.
Rename / Remove in **Published results** are recorded the same way.

---

# Roll sheets (010)

Run **before** deploying the matching code — the roll sheet and student form use the new columns.

1. Supabase → SQL Editor → run `migrations/010_roll_sheets.sql`.
2. Deploy the code.
3. Academic → **Import details** → upload each existing roll sheet (.docx) to fill in Bangla names,
   parents' names and sessions. Old .doc files: open in Word → Save As → .docx first.
4. Exams → **Roll sheet** → semester + exam year → check / save the subject list (add lab titles
   once) → check the students → Download (Word).

---

# Promotion (011)

Run **before** deploying the matching code — the lists filter on the new `status` column.

1. Supabase → SQL Editor → run `migrations/011_promotion.sql`.
2. Deploy the code.

Academic → **Promote students** after each exam: pick the semester; every student gets a suggestion
(held back only when RU's published result says Fail / Not promoted; semester 8 → Graduate). Change
any student by hand — a hold-back needs a reason. **Apply** moves the whole semester in one step and
starts attendance, the eligibility override and exam registration fresh. Every move is kept in
`student_moves`; **Undo** under "Recent promotions" puts a batch back (students moved again since are
left alone). Graduates move to the **Alumni** section (Academic office and HOD: grouped by graduation year,
final CGPA, contacts, CSV download), leave Academic, Exams, roll sheets and teacher rosters, stay in
Finance while they owe money (never billed again), and keep their portal login.

---

# Ending courses (012)

Run **before** deploying the matching code.

1. Supabase → SQL Editor → run `migrations/012_course_status.sql`.
2. Deploy the code.

Academic → **Curriculum**: every running course has **End course** (or **End all semester N courses**).
Confirm the batch it ran for — suggested from the semester's Regular students (e.g. 2024-25) — and it
moves to **Ended courses**, grouped by batch, with when and by whom. Ended courses leave the
attendance / CT course picker and the teacher portal; their teachers can no longer change CT marks
(the academic office and HOD still can), and the CA / lab mark sheets still list them. **Reopen**
puts a course back to running.

---

# Teachers list (013)

Run **before** deploying the matching code.

1. Supabase → SQL Editor → run `migrations/013_teachers.sql`.
2. Deploy the code.

Creates `teachers` (one row per email), filled from every teacher already on a course plus the
department's Course Instructors sheet (designations, phones), and unifies "Sharmin Akter/Aktar".
A trigger adds whoever is put on a course to the list automatically.
Academic → **Teachers**: everyone with contact details and every course they have had (running and
ended, by batch); Add / Edit / Assign course. Academic → **Curriculum**: pick a semester → **Assign
teachers** lists all its courses with a teacher box (type or pick a suggestion; the email fills in)
and one Save; the Add / Edit course forms suggest teachers too.

---

# MCQ exams (014)

Run **before** deploying the matching code.

1. Supabase → SQL Editor → run `migrations/014_mcq_exams.sql`.
2. Deploy the code.

Creates `mcq_exams` (title, semester or link-only, time limit, draft/open/closed, link code + password,
questions with the answer key as jsonb) and `mcq_attempts` (one per roll per exam: deadline set by the
server at start, saved answers, score). Only the HOD can read or change them (RLS); students and link
guests go through `/api/mcq/*` (service role), which never sends the answer key before submission and
enforces the timer (30 s grace; overdue attempts are graded on their saved answers).
With **Shuffle questions** on (default) each attempt gets its own question order at the start; answers are
stored in the original order, so results and grading don't depend on it.
HOD → **MCQ Exams**: New exam → upload the question set (PDF / Word / text) or paste it → check every
question and tick its answer → Create → **Open** → **Share** (link + password, message to copy).
**Results**: scores best first, Excel download, Reset (sit again). **Close**: no new joins; unfinished
attempts are graded. Students of the exam's semester see it at the top of their portal (no password);
anyone else opens `/mcq/<code>`, enters the password, name and roll.

# Online judge — coding tests (015)

Run **before** deploying the matching code.

1. Supabase → SQL Editor → run `migrations/015_online_judge.sql`.
2. Deploy the code.
3. (When the judge server is ready) Vercel → Settings → Environment Variables (Production): `JUDGE0_URL`
   (e.g. `http://<server-ip>:2358`) and `JUDGE0_AUTH_TOKEN` (the token set on that server) — or
   `JUDGE0_RAPIDAPI_KEY` for the hosted RapidAPI service — then redeploy. Until then everything works except
   judging: submissions wait as "Waiting for the judge" and are judged once it is connected
   (Results → **Judge waiting**, or automatically when the student's page is open).

Creates `judge_problems` (shared problem bank: statement, samples, hidden test cases, limits; every teacher
reads it, only the author or the HOD changes a problem), `judge_tests` (lab test / exam / assignment /
practice / contest; semester or link-only; languages C, C++, Java; optional per-person timer and deadline;
strict mode), `judge_participants` (one per roll per test, with warnings, every time they left the page,
and blocked) and `judge_submissions` (code, verdict, tests passed, marks). A teacher reads their own tests'
participants and submissions; the HOD reads all. `judge_violation()` (service role only) counts a leave
atomically: one leave = one count (events within 4 s merged); 1st = warning, 2nd = blocked.
Students and link guests go through `/api/judge/*` (service role), which never sends hidden test cases.
**Strict mode** (default on): no copy / cut / paste / drag-and-drop / right-click in the code editor and big
sudden insertions refused; leaving the page (tab, app, window over 1.5 s, closing a timed test) → 1st
warning, 2nd logged out + blocked from that test until the **HOD** unblocks (Results → Unblock; warnings
reset, the record stays). Teachers: teacher portal → **Coding tests**; HOD: dashboard → **Coding Tests**.

# MCQ strict mode (016)

Run **after 015 and before** deploying the matching code (the MCQ editor saves the new `strict` setting).

1. Supabase → SQL Editor → run `migrations/016_mcq_strict.sql`.
2. Deploy the code.

Adds `mcq_exams.strict` (new exams: on; exams that already existed: off) and, on `mcq_attempts`, `warnings`,
`violations` (every time they left), `blocked`, `blocked_at`, plus `mcq_violation()` (service role only;
same rule as coding tests: one leave = one count, 1st = warning, 2nd = blocked). A blocked person can't save,
submit or rejoin (`/api/mcq/*`); the HOD unblocks in **Results → Unblock** (their timer kept running;
warnings reset, the record stays). Strict MCQ pages also block copying the questions.
Student portal: **Online tests** tab (own portal only, not "View as student") lists open MCQ exams and
coding tests for the semester and past results (`/api/mcq/mine`, `/api/judge/mine`).

# Rate limits (017)

Can run before or after deploying the matching code: until it runs, the app works as before, just without
the limits (each request logs "rate limit unavailable").

1. Supabase → SQL Editor → run `migrations/017_rate_limits.sql`.

Adds `rate_limits` (no access for anon / signed-in users) and `rate_limit()` (service role only), used by:
- **Joining an MCQ exam or a coding test** with its password: after 20 wrong passwords from one network for
  one exam/test within 10 minutes, password checks stop for the rest of that window (signed-in students of
  the exam's semester need no password and are never limited).
- **/teacher-login "email me a link"**: at most 10 requests an hour per network and 3 per 15 minutes per
  address; past that the form gives its usual answer but sends nothing.

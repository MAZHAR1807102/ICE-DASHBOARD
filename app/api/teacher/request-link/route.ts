import { NextResponse } from 'next/server';
import { createAdminClient } from '../../../../utils/supabase-admin';
import { clientIp, rateLimit } from '../../../../utils/rate-limit';
import { ensureTeacherAccount, sendTeacherLink, teacherSignInUrl } from '../../../../utils/teacher-links';

// Public: a teacher asks for a fresh sign-in link. Only emails listed as a course teacher get one,
// and the response is the same either way so the form can't be used to discover addresses.
export async function POST(request: Request) {
  const generic = NextResponse.json({ message: 'If that email belongs to a course teacher, a sign-in link is on its way.' });
  try {
    const { email } = await request.json();
    const address = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!address.includes('@')) return generic;

    const admin = createAdminClient();
    // Flood guard (same answer either way): 10 requests an hour per network, 3 per 15 minutes per address.
    if ((await rateLimit(admin, `teacher-link:ip:${clientIp(request)}`, 3600)) > 10) return generic;
    if ((await rateLimit(admin, `teacher-link:mail:${address}`, 900)) > 3) return generic;
    // Exact (case-insensitive) match done here: a LIKE pattern would treat % _ * in the typed
    // address as wildcards and match other teachers' emails.
    const { data: rows } = await admin
      .from('courses')
      .select('course_code, course_name, semester, credit, teacher_name, teacher_email')
      .not('teacher_email', 'is', null);
    const courses = (rows ?? [])
      .filter((c) => c.teacher_email?.trim().toLowerCase() === address)
      .map((c) => ({ course_code: c.course_code, course_name: c.course_name, semester: c.semester, credit: c.credit, teacher_name: c.teacher_name }));
    if (courses.length === 0) return generic;

    const name = courses[0].teacher_name ?? '';
    const origin = new URL(request.url).origin;
    await ensureTeacherAccount(admin, address, name);
    const signInUrl = await teacherSignInUrl(admin, address, origin);
    await sendTeacherLink({ to: address, name, courses, signInUrl, origin });
    return generic;
  } catch (error) {
    console.error('Teacher link request error:', error);
    return generic;
  }
}

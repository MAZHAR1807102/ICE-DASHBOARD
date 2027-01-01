import { NextResponse } from 'next/server';
import { requireRole } from '../../../../utils/supabase-server';
import { isExamEligible } from '../../../../utils/eligibility';
import { totalDue } from '../../../../utils/types';

export async function POST(request: Request) {
  const auth = await requireRole(['exam', 'hod']);
  if ('error' in auth) return auth.error;
  const { supabase } = auth;

  try {
    const body = await request.json();
    const targetSemester = body.semester;

    // 1. Fetch the students with their attendance and balances
    let query = supabase.from('master_students')
      .select('id, attendance_percentage, exam_reg_status, eligibility_override, monthly_due, semester_due, exam_due, attendance_fine')
      .eq('status', 'active');

    if (targetSemester && targetSemester !== 'All') {
      query = query.eq('semester', parseInt(targetSemester));
    }

    const { data: students, error: studentError } = await query;
    if (studentError) throw studentError;
    if (!students || students.length === 0) {
      return NextResponse.json({ message: 'No students found.' }, { status: 404 });
    }

    // 2. Apply the department rule (see utils/eligibility.ts). Attendance that hasn't been entered
    // yet is no reason to block — the student portal shows "waiting" and fines skip it too — but
    // dues still block.
    const waiting = students.filter(s => s.attendance_percentage === null && !s.eligibility_override);
    const shouldBlock = (s: (typeof students)[number]) => s.attendance_percentage === null && !s.eligibility_override
      ? totalDue(s) > 0
      : !isExamEligible({ attendance_percentage: s.attendance_percentage, eligibility_override: s.eligibility_override, total_due: totalDue(s) });
    const toBlock = students
      .filter(s => s.exam_reg_status !== 'Blocked')
      .filter(shouldBlock)
      .map(s => s.id);

    // 3. Block them in a single update
    if (toBlock.length > 0) {
      const { error: updateError } = await supabase
        .from('master_students')
        .update({ exam_reg_status: 'Blocked' })
        .in('id', toBlock);
      if (updateError) throw updateError;
    }
    const blockedCount = toBlock.length;

    return NextResponse.json({ 
      success: true, 
      message: `Eligibility check complete. ${blockedCount} student${blockedCount === 1 ? ' was' : 's were'} blocked.`
        + (waiting.length ? ` ${waiting.length} ha${waiting.length === 1 ? 's' : 've'} no attendance entered yet, so only their dues were checked — run the check again once it is in.` : ''),
    }, { status: 200 });

  } catch (error) {
    console.error('Eligibility check error:', error);
    return NextResponse.json({ error: 'Failed to process eligibility' }, { status: 500 });
  }
}
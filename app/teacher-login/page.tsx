'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Clock, MailCheck, Send } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import HelpEmail from '../components/HelpEmail';
import SignInAlert, { type SignInProblem } from '../components/SignInAlert';
import { Button, Field, inputClass } from '../components/ui';

function TeacherLoginForm() {
  const expired = useSearchParams().get('expired') === '1';
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [problem, setProblem] = useState<SignInProblem | null>(null);
  const emailField = useRef<HTMLInputElement>(null);
  const sentHeading = useRef<HTMLParagraphElement>(null);
  // Move focus with the change: to the confirmation once sent, back to the field after a problem.
  useEffect(() => {
    if (status === 'sent') sentHeading.current?.focus();
    else if (problem) emailField.current?.focus();
  }, [status, problem]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('sending');
    setProblem(null);
    // The server answers the same way whether or not the address is listed (so it can't be probed);
    // only a failed request or a server error means the link really didn't go out.
    const res = await fetch('/api/teacher/request-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    }).catch(() => null);
    if (!res?.ok) {
      setProblem({ text: 'Couldn’t send the link. Check your connection and try again.' });
      setStatus('idle');
      return;
    }
    setStatus('sent');
  };

  if (status === 'sent') {
    return (
      <div className="text-center" role="status">
        <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600"><MailCheck className="size-7" aria-hidden /></span>
        <p ref={sentHeading} tabIndex={-1} className="text-lg font-semibold text-slate-900 focus:outline-none">Check your inbox</p>
        <p className="mt-2 text-sm text-slate-600">If <b>{email}</b> is listed as a course teacher, a sign-in link is on its way. It can take a minute — check spam too.</p>
        <Button variant="ghost" className="mt-4" onClick={() => setStatus('idle')}>Use a different email</Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {problem && <SignInAlert id="signin-problem" problem={problem} />}
      {expired && (
        <div className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-900 ring-1 ring-amber-200" role="alert">
          <Clock className="mt-0.5 size-4 shrink-0" aria-hidden /> That sign-in link has expired or was already used. Request a new one below.
        </div>
      )}
      <Field label="Your email" hint="The address the academic office has on file for your course.">
        <input ref={emailField} aria-invalid={problem ? true : undefined} aria-describedby={problem ? 'signin-problem' : undefined} type="email" name="email" required autoComplete="email" autoCapitalize="off" spellCheck={false} value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputClass} h-11`} placeholder="you@example.com" />
      </Field>
      <Button type="submit" size="lg" icon={Send} loading={status === 'sending'} className="w-full">Email me a sign-in link</Button>
    </form>
  );
}

export default function TeacherLoginPage() {
  return (
    <AuthLayout
      title="Enter CT marks in minutes."
      subtitle="Teacher sign in"
      accent="from-indigo-700 via-violet-700 to-purple-700"
      highlights={['Only your own courses and students', 'Type marks or upload a spreadsheet', 'No password — we email you a one-time link']}
      footer={<>
        <p>No link after a few minutes? Check spam, or email <HelpEmail /></p>
        <p className="mt-2">Office staff sign in from the <Link href="/login" className="font-semibold text-indigo-600 hover:underline">faculty page</Link>.</p>
      </>}
    >
      <Suspense>
        <TeacherLoginForm />
      </Suspense>
    </AuthLayout>
  );
}

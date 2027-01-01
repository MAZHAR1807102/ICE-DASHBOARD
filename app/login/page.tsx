'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { LogIn } from 'lucide-react';
import { supabase } from '../../utils/supabase';
import { FACULTY_ROLES, ROLE_HOME, roleFromMetadata } from '../../utils/auth';
import AuthLayout from '../components/AuthLayout';
import HelpEmail from '../components/HelpEmail';
import SignInAlert, { CONNECTION_PROBLEM, passwordSignInProblem, type SignInProblem } from '../components/SignInAlert';
import { Button, Field, inputClass } from '../components/ui';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<SignInProblem | null>(null);
  const emailField = useRef<HTMLInputElement>(null);
  // After a problem, put the keyboard back on the first field (the button was disabled while loading).
  useEffect(() => { if (problem) emailField.current?.focus(); }, [problem]);
  const [isLoading, setIsLoading] = useState(false);

  // Already-signed-in visitors are redirected away from this page by proxy.ts.

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setProblem(null);

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      const role = roleFromMetadata(data.user?.app_metadata);
      const found = passwordSignInProblem(authError, role, FACULTY_ROLES, 'Wrong email or password.');
      if (found || !role) {
        if (data.session) await supabase.auth.signOut();
        setProblem(found ?? CONNECTION_PROBLEM);
        setIsLoading(false);
        return;
      }

      // Full navigation so the proxy sees the new session cookie.
      window.location.replace(ROLE_HOME[role]);
    } catch {
      setProblem(CONNECTION_PROBLEM);
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Run the department from one place."
      subtitle="Faculty sign in"
      highlights={['Billing, payments and receipts', 'Courses, attendance and CT marks', 'Eligibility checks and results']}
      footer={<>
        <p>Course teacher entering CT marks? <Link href="/teacher-login" className="font-semibold text-indigo-600 hover:underline">Sign in here</Link></p>
        <p className="mt-2">Locked out? Email <HelpEmail /></p>
      </>}
    >
      <form className="space-y-5" onSubmit={handleLogin}>
        {problem && <SignInAlert id="signin-problem" problem={problem} />}
        <Field label="Department email">
          <input ref={emailField} aria-invalid={problem ? true : undefined} aria-describedby={problem ? 'signin-problem' : undefined} type="email" name="username" required autoComplete="username" autoCapitalize="off" spellCheck={false} value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputClass} h-11`} />
        </Field>
        <Field label="Password">
          <input aria-invalid={problem ? true : undefined} aria-describedby={problem ? 'signin-problem' : undefined} type="password" name="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputClass} h-11`} />
        </Field>
        <Button type="submit" size="lg" icon={LogIn} loading={isLoading} className="w-full">Sign in</Button>
      </form>
    </AuthLayout>
  );
}

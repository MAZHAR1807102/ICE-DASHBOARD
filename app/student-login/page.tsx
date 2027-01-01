'use client';

import React, { useEffect, useRef, useState } from 'react';
import { LogIn } from 'lucide-react';
import { supabase } from '../../utils/supabase';
import { isRuId, normalizeRuId, roleFromMetadata, studentEmail } from '../../utils/auth';
import SignInAlert, { CONNECTION_PROBLEM, passwordSignInProblem, type SignInProblem } from '../components/SignInAlert';
import AuthLayout from '../components/AuthLayout';
import HelpEmail from '../components/HelpEmail';
import { Button, Field, inputClass } from '../components/ui';

export default function StudentLogin() {
  const [ruId, setRuId] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<SignInProblem | null>(null);
  const idField = useRef<HTMLInputElement>(null);
  // After a problem, put the keyboard back on the first field (the button was disabled while loading).
  useEffect(() => { if (problem) idField.current?.focus(); }, [problem]);
  const [isLoading, setIsLoading] = useState(false);

  // Already-signed-in visitors are redirected away from this page by proxy.ts.

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isRuId(ruId)) {
      setProblem({ text: 'An RU ID is 10 digits, like 2538520145.' });
      return;
    }
    setIsLoading(true);
    setProblem(null);

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: studentEmail(ruId),
        password,
      });
      const found = passwordSignInProblem(authError, roleFromMetadata(data.user?.app_metadata), ['student'], 'Wrong RU ID or password.');
      if (found) {
        if (data.session) await supabase.auth.signOut();
        setProblem(found);
        setIsLoading(false);
        return;
      }
    } catch {
      setProblem(CONNECTION_PROBLEM);
      setIsLoading(false);
      return;
    }

    // Full navigation so the proxy sees the new session cookie.
    window.location.replace('/student');
  };

  return (
    <AuthLayout
      title="Everything about your studies, in one place."
      subtitle="Student sign in"
      accent="from-violet-600 via-indigo-600 to-indigo-700"
      highlights={['Results history and CGPA', 'CT marks and attendance for every course', 'Fees, payments and receipts']}
      footer={<>
        <p>Forgot your password? The academic office resets it.</p>
        <p className="mt-2">Or email <HelpEmail /></p>
      </>}
    >
      <form className="space-y-5" onSubmit={handleLogin}>
        {problem && <SignInAlert id="signin-problem" problem={problem} />}
        <Field label="RU ID" hint="10 digits">
          <input ref={idField} aria-invalid={problem ? true : undefined} aria-describedby={problem ? 'signin-problem' : undefined} type="text" name="username" autoComplete="username" inputMode="numeric" autoCapitalize="off" spellCheck={false} required value={ruId} onChange={(e) => setRuId(normalizeRuId(e.target.value))} className={`${inputClass} h-11 tracking-wide`} placeholder="e.g. 2538520145" />
        </Field>
        <Field label="Password">
          <input aria-invalid={problem ? true : undefined} aria-describedby={problem ? 'signin-problem' : undefined} type="password" name="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputClass} h-11`} />
        </Field>
        <Button type="submit" size="lg" icon={LogIn} loading={isLoading} className="w-full">Open my profile</Button>
      </form>
    </AuthLayout>
  );
}

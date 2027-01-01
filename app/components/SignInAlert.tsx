import Link from 'next/link';
import { AlertCircle } from 'lucide-react';
import { type Role, signInPageFor } from '../../utils/auth';
import { HELP_EMAIL } from '../../utils/contact';

// What went wrong at sign-in, in words the visitor can act on, with a way out when there is one.
export type SignInProblem = { text: string; link?: { href: string; label: string } };

export const CONNECTION_PROBLEM: SignInProblem = { text: 'Can’t reach the portal. Check your connection and try again.' };

// Turns a password sign-in result into a problem to show, or null when the visitor may continue.
// Supabase returns (not throws) network failures: status 0 or missing, or a 5xx from the server.
export function passwordSignInProblem(
  error: { status?: number } | null,
  role: Role | null,
  allowed: Role[],
  invalidText: string,
): SignInProblem | null {
  if (error) {
    if (error.status === 429) return { text: 'Too many attempts. Wait a minute, then try again.' };
    if (!error.status || error.status >= 500) return CONNECTION_PROBLEM;
    return { text: invalidText };
  }
  if (!role) return { text: `This account isn’t set up for the portal yet. Email ${HELP_EMAIL}.` };
  if (!allowed.includes(role)) {
    const page = signInPageFor(role);
    return { text: `This account signs in on the ${page.name}.`, link: { href: page.href, label: `Go to the ${page.name}` } };
  }
  return null;
}

export default function SignInAlert({ problem, id }: { problem: SignInProblem; id?: string }) {
  return (
    <div id={id} className="flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2.5 text-sm text-rose-700 ring-1 ring-rose-200" role="alert">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>
        {problem.text}
        {problem.link && (
          <> <Link href={problem.link.href} className="font-semibold text-rose-800 underline underline-offset-2 hover:text-rose-900">{problem.link.label} →</Link></>
        )}
      </span>
    </div>
  );
}

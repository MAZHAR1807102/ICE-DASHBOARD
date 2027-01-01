import { HELP_EMAIL } from '../../utils/contact';

// The help address as a mail link, styled like the other links in sign-in footers.
export default function HelpEmail() {
  return <a href={`mailto:${HELP_EMAIL}`} className="whitespace-nowrap font-semibold text-indigo-600 hover:underline">{HELP_EMAIL}</a>;
}

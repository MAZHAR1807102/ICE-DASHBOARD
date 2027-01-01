import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Student sign in | CSE Department Portal' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

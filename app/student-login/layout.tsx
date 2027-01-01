import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Student sign in' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

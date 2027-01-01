import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Faculty sign in' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { isDemoMode } from '../demo-mode';
import { AppShell } from './app-shell';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'NEXUS Workspace',
  description: 'Build and test saved NEXUS workflows.',
};

export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  if (process.env.NEXT_PHASE === 'phase-production-build') {
    return (
      <AppShell
        user={{ name: 'Build Prerender', email: 'build@nexus.local', role: 'ADMIN' }}
      >
        {children}
      </AppShell>
    );
  }
  if (isDemoMode) {
    return (
      <AppShell
        user={{ name: 'NEXUS Demo', email: 'demo@nexus.local', role: 'USER' }}
      >
        {children}
      </AppShell>
    );
  }
  const cookieHeader = (await cookies())
    .getAll()
    .map(({ name, value }) => `${name}=${value}`)
    .join('; ');
  if (!cookieHeader) redirect('/login');
  let response: Response;
  try {
    response = await fetch(
      `${process.env.NEXUS_API_URL ?? 'http://localhost:4000'}/api/auth/me`,
      { headers: { cookie: cookieHeader }, cache: 'no-store' },
    );
  } catch {
    redirect('/login?unavailable=1');
  }
  if (!response.ok) redirect('/login');
  const result = (await response.json()) as {
    user: { name: string | null; email: string; role: 'USER' | 'ADMIN' };
  };
  return <AppShell user={result.user}>{children}</AppShell>;
}

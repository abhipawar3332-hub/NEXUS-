import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { isDemoMode } from '../demo-mode';

export const dynamic = 'force-dynamic';

export default async function SuperAdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  if (process.env.NEXT_PHASE === 'phase-production-build') {
    return <>{children}</>;
  }
  if (isDemoMode) {
    return <>{children}</>;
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
  const { user } = (await response.json()) as {
    user: { role: 'USER' | 'ADMIN' };
  };
  if (user.role !== 'ADMIN') redirect('/app/dashboard');
  return <>{children}</>;
}

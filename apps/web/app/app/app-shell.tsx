'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { apiRequest } from '../api-client';
import { BrandMark } from '../brand-mark';
import { isDemoMode } from '../demo-mode';

const navigation = [
  { label: 'Dashboard', href: '/app/dashboard', icon: '⌂' },
  { label: 'Workflows', href: '/app/workflows', icon: '◇' },
  { label: 'Templates', href: '/app/templates', icon: '▤' },
  { label: 'Executions', href: '/app/executions', icon: '↗' },
  { label: 'Settings', href: '/app/settings', icon: '⚙' },
];

type AppUser = { name: string | null; email: string; role: 'USER' | 'ADMIN' };

export function AppShell({
  children,
  user,
}: {
  children: React.ReactNode;
  user: AppUser;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [error, setError] = useState('');
  const [currentUser, setCurrentUser] = useState<AppUser>(user);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setCurrentUser(user);
  }, [user]);

  useEffect(() => {
    if (!isDemoMode) return;
    let mounted = true;
    apiRequest<{ user: Omit<AppUser, 'role'> & { role?: AppUser['role'] } }>(
      '/auth/me',
    )
      .then(({ user: demoUser }) => {
        if (mounted)
          setCurrentUser({ ...demoUser, role: demoUser.role ?? 'USER' });
      })
      .catch((cause: unknown) => {
        if (mounted) {
          setError(
            cause instanceof Error
              ? cause.message
              : 'Could not load the local demo profile.',
          );
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  async function logout() {
    if (signingOut) return;
    setSigningOut(true);
    setError('');
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not sign out.');
      setSigningOut(false);
    }
  }

  const activePage = [
    ...navigation,
    ...(currentUser.role === 'ADMIN'
      ? [{ label: 'Enquiries', href: '/app/admin/enquiries', icon: '✉' }]
      : []),
  ].find(
    (item) =>
      pathname === item.href ||
      (item.label === 'Workflows' && pathname.startsWith('/app/workflows')) ||
      (item.label === 'Enquiries' &&
        pathname.startsWith('/app/admin/enquiries')) ||
      (item.label === 'Executions' && pathname.startsWith('/app/executions')),
  );

  return (
    <div className="nexus-app">
      <aside className="app-sidebar">
        <Link
          className="app-brand"
          href="/app/dashboard"
          aria-label="NEXUS dashboard"
        >
          <BrandMark />
          <span>NEXUS</span>
        </Link>
        <span className="sidebar-section-label">WORKSPACE</span>
        <nav className="sidebar-nav" aria-label="Application navigation">
          {[
            ...navigation,
            ...(currentUser.role === 'ADMIN'
              ? [
                  {
                    label: 'Enquiries',
                    href: '/app/admin/enquiries',
                    icon: '✉',
                  },
                ]
              : []),
          ].map((item) => {
            const active =
              pathname === item.href ||
              (item.label === 'Workflows' &&
                pathname.startsWith('/app/workflows')) ||
              (item.label === 'Enquiries' &&
                pathname.startsWith('/app/admin/enquiries'));

            return (
              <Link
                className={`sidebar-link${active ? ' is-active' : ''}`}
                href={item.href}
                key={item.label}
                aria-current={active ? 'page' : undefined}
              >
                <span className="sidebar-link-icon" aria-hidden="true">
                  {item.icon}
                </span>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <span className="sidebar-avatar" aria-hidden="true">
              {(currentUser.name ?? currentUser.email)
                .slice(0, 1)
                .toUpperCase()}
            </span>
            <div>
              <strong>{currentUser.name ?? currentUser.email}</strong>
              <span>{currentUser.email}</span>
            </div>
          </div>
          <button
            className="sidebar-logout"
            type="button"
            onClick={logout}
            disabled={signingOut}
          >
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </aside>
      <div className="app-main">
        <header className="app-topbar">
          <span className="topbar-context">
            NEXUS <span aria-hidden="true">/</span>{' '}
            {activePage?.label ?? 'Workspace'}
            {isDemoMode && (
              <span className="demo-indicator">
                LOCAL DEMO · THIS BROWSER ONLY
              </span>
            )}
          </span>
          <span className="topbar-badge">{currentUser.email}</span>
          <button
            className="topbar-logout"
            type="button"
            onClick={logout}
            aria-label="Sign out"
            disabled={signingOut}
          >
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </header>
        {error && (
          <div className="app-alert app-alert-error" role="alert">
            {error}
          </div>
        )}
        <main className="app-content">{children}</main>
        {!pathname.startsWith('/app/workflows/') && (
          <footer className="app-footer">
            <span>Developed by ABHISHEK DIGARSE</span>
          </footer>
        )}
      </div>
    </div>
  );
}

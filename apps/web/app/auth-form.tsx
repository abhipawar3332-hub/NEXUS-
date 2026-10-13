'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { apiRequest } from './api-client';
import { BrandMark } from './brand-mark';
import { isDemoMode } from './demo-mode';

export function AuthForm({
  mode,
  unavailable,
}: {
  mode: 'login' | 'register';
  unavailable?: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const registering = mode === 'register';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form.entries());
    if (body.name === '') delete body.name;
    try {
      await apiRequest(`/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      router.replace('/app/dashboard');
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not reach the NEXUS API. Confirm it is running.',
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="auth-page">
      <Link className="app-brand auth-brand" href="/" aria-label="NEXUS home">
        <BrandMark />
        <span>NEXUS</span>
      </Link>
      <section className="auth-card">
        <span className="eyebrow app-eyebrow">
          <span /> {isDemoMode ? 'LOCAL DEMO SESSION' : 'SECURE WORKSPACE'}
        </span>
        <h1>{registering ? 'Create your account' : 'Welcome back'}</h1>
        <p>
          {registering
            ? isDemoMode
              ? 'Create a temporary local demo profile. No password or account is sent to a server.'
              : 'Set up an account and a private workspace to save your workflows.'
            : isDemoMode
              ? 'Enter any email and password to open this browser-only demo workspace.'
              : 'Sign in to continue to your NEXUS workspace.'}
        </p>
        {isDemoMode && (
          <div className="editor-demo-note">
            Demo profile and workflows are stored in this browser only. This is
            not production authentication or PostgreSQL persistence.
          </div>
        )}
        {unavailable && (
          <div className="app-alert app-alert-error" role="alert">
            The API is not reachable. Start the API and check its required
            environment configuration.
          </div>
        )}
        {error && (
          <div className="app-alert app-alert-error" role="alert">
            {error}
          </div>
        )}
        <form className="auth-form" onSubmit={submit}>
          {registering && (
            <div className="field-group">
              <label htmlFor="auth-name">Name</label>
              <span className="auth-field-icon" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none">
                  <circle cx="10" cy="6" r="3.1" />
                  <path d="M3.8 17c.3-3.1 2.6-5 6.2-5s5.9 1.9 6.2 5" />
                </svg>
              </span>
              <input
                id="auth-name"
                name="name"
                type="text"
                autoComplete="name"
                maxLength={120}
              />
            </div>
          )}
          <div className="field-group">
            <label htmlFor="auth-email">Email address</label>
            <span className="auth-field-icon" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="none">
                <rect x="2.5" y="4" width="15" height="12" rx="2" />
                <path d="m3.2 5 6.8 5.5L16.8 5" />
              </svg>
            </span>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={320}
            />
          </div>
          <div className="field-group auth-password-field">
            <label htmlFor="auth-password">Password</label>
            <span className="auth-field-icon" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="none">
                <rect x="3.5" y="8" width="13" height="9" rx="2" />
                <path d="M6.5 8V5.8a3.5 3.5 0 0 1 7 0V8m-3.5 3.5v2" />
              </svg>
            </span>
            <input
              id="auth-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={registering ? 'new-password' : 'current-password'}
              required
              minLength={registering ? 10 : 1}
              maxLength={128}
            />
            <button
              className="auth-password-toggle"
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((visible) => !visible)}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
            {registering && (
              <span className="field-help">
                {isDemoMode
                  ? 'Demo mode does not store or transmit this password.'
                  : 'Use at least 10 characters. Passwords are securely hashed.'}
              </span>
            )}
          </div>
          <button
            className="app-button app-button-primary auth-submit"
            type="submit"
            disabled={pending}
          >
            {pending
              ? 'Please wait…'
              : registering
                ? 'Create account'
                : 'Sign in'}
          </button>
        </form>
        <p className="auth-switch">
          {registering ? 'Already have an account?' : 'New to NEXUS?'}{' '}
          <Link href={registering ? '/login' : '/register'}>
            {registering ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
      </section>
      <Link className="auth-back-link" href="/">
        ← Back to NEXUS
      </Link>
    </main>
  );
}

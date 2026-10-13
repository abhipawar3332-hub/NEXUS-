'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest } from '../../api-client';
import { isDemoMode } from '../../demo-mode';

export default function SettingsPage() {
  const [name, setName] = useState('');
  const [savedName, setSavedName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let mounted = true;
    apiRequest<{ profile: { email: string; name: string | null } }>('/settings')
      .then(({ profile }) => {
        if (mounted) {
          setName(profile.name ?? '');
          setSavedName(profile.name ?? '');
          setEmail(profile.email);
        }
      })
      .catch((cause: unknown) => {
        if (mounted)
          setError(
            cause instanceof Error ? cause.message : 'Could not load settings.',
          );
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const result = await apiRequest<{ user: { name: string } }>('/settings', {
        method: 'PATCH',
        body: JSON.stringify({ name }),
      });
      setName(result.user.name);
      setSavedName(result.user.name);
      setMessage('Profile settings saved.');
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not save settings.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="form-page">
      <section className="page-heading">
        <div>
          <span className="eyebrow app-eyebrow">
            <span /> PREFERENCES
          </span>
          <h1>Settings</h1>
          <p>
            {isDemoMode
              ? 'Manage your local demo profile. Changes remain in this browser.'
              : 'Manage your account profile.'}
          </p>
        </div>
      </section>
      {error && (
        <div className="app-alert app-alert-error" role="alert">
          {error}
        </div>
      )}
      {message && (
        <div className="app-alert app-alert-success" role="status">
          {message}
        </div>
      )}
      <form className="workflow-form settings-form" onSubmit={save}>
        <section className="form-card">
          <div className="form-section-heading">
            <span className="form-section-number">01</span>
            <div>
              <h2>Profile</h2>
              <p>Your workspace account details.</p>
              {isDemoMode && (
                <span className="field-help">
                  Demo profile settings are saved to this browser only.
                </span>
              )}
            </div>
          </div>
          {loading ? (
            <p className="table-message">Loading profile…</p>
          ) : (
            <div className="form-fields">
              <div className="field-group">
                <label htmlFor="profile-name">Name</label>
                <input
                  id="profile-name"
                  required
                  minLength={1}
                  maxLength={120}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </div>
              <div className="field-group">
                <label htmlFor="profile-email">Email</label>
                <input id="profile-email" value={email} readOnly />
                <span className="field-help">
                  Email address cannot be changed here.
                </span>
              </div>
            </div>
          )}
        </section>
        <div className="form-actions">
          <button
            className="app-button app-button-secondary"
            type="button"
            onClick={() => setName(savedName)}
          >
            Cancel
          </button>
          <button
            className="app-button app-button-primary"
            type="submit"
            disabled={loading || saving}
          >
            {saving ? 'Saving…' : 'Save settings'}
          </button>
        </div>
      </form>
    </div>
  );
}

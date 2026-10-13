'use client';

import { useState } from 'react';
import { apiRequest } from '../api-client';

type EnquiryFields = {
  name: string;
  email: string;
  phone: string;
  message: string;
};

const initialFields: EnquiryFields = {
  name: '',
  email: '',
  phone: '',
  message: '',
};

export function EnquiryForm() {
  const [fields, setFields] = useState(initialFields);
  const [website, setWebsite] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  function update(field: keyof EnquiryFields, value: string) {
    setFields((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await apiRequest('/enquiries', {
        method: 'POST',
        body: JSON.stringify({ ...fields, website }),
      });
      setSubmitted(true);
      setFields(initialFields);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Your enquiry could not be sent. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  if (submitted) {
    return (
      <div className="app-alert app-alert-success" role="status">
        Your enquiry was sent. Thank you — we&apos;ll be in touch.
        <button
          className="table-text-button"
          type="button"
          onClick={() => setSubmitted(false)}
        >
          Send another
        </button>
      </div>
    );
  }

  return (
    <form className="form-card enquiry-form" onSubmit={submit}>
      {error && (
        <div className="app-alert app-alert-error" role="alert">
          {error}
        </div>
      )}
      <div className="enquiry-fields">
        <label>
          Name
          <input
            autoComplete="name"
            maxLength={160}
            required
            value={fields.name}
            onChange={(event) => update('name', event.target.value)}
          />
        </label>
        <label>
          Email
          <input
            autoComplete="email"
            type="email"
            maxLength={320}
            required
            value={fields.email}
            onChange={(event) => update('email', event.target.value)}
          />
        </label>
        <label>
          Phone
          <input
            autoComplete="tel"
            type="tel"
            maxLength={30}
            required
            value={fields.phone}
            onChange={(event) => update('phone', event.target.value)}
          />
        </label>
        <label className="enquiry-message-field">
          How can we help?
          <textarea
            minLength={10}
            maxLength={5000}
            required
            rows={6}
            value={fields.message}
            onChange={(event) => update('message', event.target.value)}
          />
        </label>
      </div>
      <label className="enquiry-honeypot" aria-hidden="true">
        Website
        <input
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />
      </label>
      <button
        className="app-button app-button-primary"
        type="submit"
        disabled={busy}
      >
        {busy ? 'Sending…' : 'Send enquiry'}
      </button>
      <p className="enquiry-privacy">
        Your details are used only to respond to this enquiry. Sign in before
        submitting to associate it with your account.
      </p>
    </form>
  );
}

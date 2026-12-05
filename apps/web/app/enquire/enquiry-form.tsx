'use client';

import { useState } from 'react';
import { apiRequest } from '../api-client';

type EnquiryFields = {
  name: string;
  email: string;
  phone: string;
  company: string;
  jobRole: string;
  enquiryType: string;
  employees: string;
  budget: string;
  subject: string;
  message: string;
};

const initialFields: EnquiryFields = {
  name: '',
  email: '',
  phone: '',
  company: '',
  jobRole: '',
  enquiryType: 'Workflow Automation',
  employees: '11-50',
  budget: '$10k-$25k',
  subject: '',
  message: '',
};

export function EnquiryForm() {
  const [fields, setFields] = useState<EnquiryFields>(initialFields);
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

    // Client-side validation checks
    if (!fields.name.trim()) {
      setError('Please enter your full name.');
      setBusy(false);
      return;
    }
    if (!fields.email.trim() || !fields.email.includes('@')) {
      setError('Please enter a valid work email address.');
      setBusy(false);
      return;
    }
    const digits = fields.phone.replace(/\D/g, '').length;
    if (digits < 7 || digits > 20) {
      setError('Please enter a valid phone number (at least 7 digits).');
      setBusy(false);
      return;
    }
    if (fields.message.trim().length < 10) {
      setError('Please provide a detailed message (at least 10 characters).');
      setBusy(false);
      return;
    }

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
          : 'Your enquiry could not be sent. Please check your connection and try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  if (submitted) {
    return (
      <div className="enquiry-success-card">
        <div className="success-icon" aria-hidden="true">✓</div>
        <h3>Enquiry Received Successfully</h3>
        <p>Thank you for reaching out to NEXUS. A workflow automation specialist has received your request and will follow up with you shortly.</p>
        <button
          className="app-button app-button-secondary"
          type="button"
          onClick={() => setSubmitted(false)}
        >
          Submit another enquiry
        </button>
      </div>
    );
  }

  return (
    <form className="saas-enquiry-form" onSubmit={submit}>
      {error && (
        <div className="app-alert app-alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="enquiry-grid-2">
        <div className="field-group">
          <label htmlFor="full-name">Full Name *</label>
          <input
            id="full-name"
            autoComplete="name"
            maxLength={160}
            required
            placeholder="Alex Morgan"
            value={fields.name}
            onChange={(event) => update('name', event.target.value)}
          />
        </div>
        <div className="field-group">
          <label htmlFor="work-email">Work Email *</label>
          <input
            id="work-email"
            autoComplete="email"
            type="email"
            maxLength={320}
            required
            placeholder="alex@company.com"
            value={fields.email}
            onChange={(event) => update('email', event.target.value)}
          />
        </div>
      </div>

      <div className="enquiry-grid-2">
        <div className="field-group">
          <label htmlFor="phone-number">Phone Number *</label>
          <input
            id="phone-number"
            autoComplete="tel"
            type="tel"
            maxLength={30}
            required
            placeholder="+1 (555) 019-2834"
            value={fields.phone}
            onChange={(event) => update('phone', event.target.value)}
          />
        </div>
        <div className="field-group">
          <label htmlFor="company-name">Company / Organization</label>
          <input
            id="company-name"
            autoComplete="organization"
            maxLength={160}
            placeholder="Acme Enterprise Inc."
            value={fields.company}
            onChange={(event) => update('company', event.target.value)}
          />
        </div>
      </div>

      <div className="enquiry-grid-2">
        <div className="field-group">
          <label htmlFor="job-role">Job Role</label>
          <input
            id="job-role"
            maxLength={120}
            placeholder="VP of Engineering / Operations"
            value={fields.jobRole}
            onChange={(event) => update('jobRole', event.target.value)}
          />
        </div>
        <div className="field-group">
          <label htmlFor="enquiry-type">Enquiry Type</label>
          <select
            id="enquiry-type"
            value={fields.enquiryType}
            onChange={(event) => update('enquiryType', event.target.value)}
          >
            <option value="General Enquiry">General Enquiry</option>
            <option value="Product Demo">Product Demo</option>
            <option value="Workflow Automation">Workflow Automation</option>
            <option value="Enterprise Solution">Enterprise Solution</option>
            <option value="Technical Support">Technical Support</option>
            <option value="Partnership">Partnership</option>
          </select>
        </div>
      </div>

      <div className="enquiry-grid-2">
        <div className="field-group">
          <label htmlFor="employee-count">Number of Employees</label>
          <select
            id="employee-count"
            value={fields.employees}
            onChange={(event) => update('employees', event.target.value)}
          >
            <option value="1-10">1–10 employees</option>
            <option value="11-50">11–50 employees</option>
            <option value="51-200">51–200 employees</option>
            <option value="201-1000">201–1,000 employees</option>
            <option value="1000+">1,000+ employees</option>
          </select>
        </div>
        <div className="field-group">
          <label htmlFor="project-budget">Project Budget (Optional)</label>
          <select
            id="project-budget"
            value={fields.budget}
            onChange={(event) => update('budget', event.target.value)}
          >
            <option value="Under $10k">Under $10k</option>
            <option value="$10k-$25k">$10k – $25k</option>
            <option value="$25k-$50k">$25k – $50k</option>
            <option value="$50k+">$50k+</option>
            <option value="Enterprise">Enterprise Custom</option>
          </select>
        </div>
      </div>

      <div className="field-group">
        <label htmlFor="enquiry-subject">Subject</label>
        <input
          id="enquiry-subject"
          maxLength={200}
          placeholder="Automating customer intake & routing workflows"
          value={fields.subject}
          onChange={(event) => update('subject', event.target.value)}
        />
      </div>

      <div className="field-group">
        <label htmlFor="enquiry-message">Detailed Message *</label>
        <textarea
          id="enquiry-message"
          minLength={10}
          maxLength={5000}
          required
          rows={5}
          placeholder="Describe your current processes, bottlenecks, and what you'd like to achieve with NEXUS..."
          value={fields.message}
          onChange={(event) => update('message', event.target.value)}
        />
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
        className="app-button app-button-primary submit-button"
        type="submit"
        disabled={busy}
      >
        {busy ? (
          <>
            <span className="spinner" aria-hidden="true" /> Sending enquiry…
          </>
        ) : (
          'Send enquiry →'
        )}
      </button>

      <p className="enquiry-privacy">
        Your data is protected under our enterprise privacy standards. We never share your information with third parties.
      </p>
    </form>
  );
}

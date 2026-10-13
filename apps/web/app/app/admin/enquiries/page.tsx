'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiRequest, formatDate } from '../../../api-client';

type EnquiryStatus = 'NEW' | 'CONTACTED' | 'CONVERTED' | 'REJECTED';
type Enquiry = {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: EnquiryStatus;
  internalNotes: string;
  createdAt: string;
  updatedAt: string;
};
type EnquiryList = {
  counts: {
    total: number;
    new: number;
    contacted: number;
    converted: number;
    rejected: number;
  };
  enquiries: Enquiry[];
};

const statuses: EnquiryStatus[] = ['NEW', 'CONTACTED', 'CONVERTED', 'REJECTED'];

export default function AdminEnquiriesPage() {
  const [data, setData] = useState<EnquiryList | null>(null);
  const [selected, setSelected] = useState<Enquiry | null>(null);
  const [status, setStatus] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [refresh, setRefresh] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query = new URLSearchParams();
      if (status) query.set('status', status);
      if (search) query.set('search', search);
      if (fromDate) query.set('fromDate', fromDate);
      if (toDate) query.set('toDate', toDate);
      setData(
        await apiRequest<EnquiryList>(`/admin/enquiries?${query.toString()}`),
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not load enquiries.',
      );
    } finally {
      setLoading(false);
    }
  }, [fromDate, search, status, toDate]);

  useEffect(() => {
    void load();
  }, [load, refresh]);

  async function openEnquiry(id: string) {
    setError('');
    setMessage('');
    try {
      const result = await apiRequest<{ enquiry: Enquiry }>(
        `/admin/enquiries/${id}`,
      );
      setSelected(result.enquiry);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not open this enquiry.',
      );
    }
  }

  async function saveEnquiry() {
    if (!selected) return;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const result = await apiRequest<{ enquiry: Enquiry }>(
        `/admin/enquiries/${selected.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status: selected.status,
            internalNotes: selected.internalNotes,
          }),
        },
      );
      setSelected(result.enquiry);
      setMessage('Enquiry updated.');
      setRefresh((value) => value + 1);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not save the enquiry.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteEnquiry() {
    if (
      !selected ||
      !window.confirm(
        `Permanently delete the enquiry from ${selected.name}? This cannot be undone.`,
      )
    ) {
      return;
    }
    setSaving(true);
    setError('');
    try {
      await apiRequest(`/admin/enquiries/${selected.id}`, { method: 'DELETE' });
      setSelected(null);
      setMessage('Enquiry deleted.');
      setRefresh((value) => value + 1);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not delete the enquiry.',
      );
    } finally {
      setSaving(false);
    }
  }

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch(searchInput.trim());
  }

  return (
    <div className="dashboard-page">
      <section className="page-heading">
        <div>
          <span className="eyebrow app-eyebrow">
            <span /> ADMINISTRATION
          </span>
          <h1>Enquiries</h1>
          <p>Review incoming requests and manage their follow-up status.</p>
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

      <section className="enquiry-stats" aria-label="Enquiry counts">
        {[
          ['Total enquiries', data?.counts.total],
          ['New', data?.counts.new],
          ['Contacted', data?.counts.contacted],
          ['Converted', data?.counts.converted],
          ['Rejected', data?.counts.rejected],
        ].map(([label, count]) => (
          <article className="stat-card" key={label}>
            <span>{label}</span>
            <strong>{loading || count === undefined ? '—' : count}</strong>
          </article>
        ))}
      </section>

      <section className="table-card">
        <div className="table-card-heading enquiry-toolbar">
          <div>
            <h2>Inbox</h2>
            <p>Search contact details or message text, then open a record.</p>
          </div>
          <form className="enquiry-filters" onSubmit={submitSearch}>
            <label>
              <span className="visually-hidden">Filter by status</span>
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="">All statuses</option>
                {statuses.map((value) => (
                  <option key={value} value={value}>
                    {value.charAt(0) + value.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="visually-hidden">Search enquiries</span>
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Name, phone, email or message"
              />
            </label>
            <label>
              <span className="visually-hidden">From date</span>
              <input
                aria-label="From date"
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(event) => setFromDate(event.target.value)}
              />
            </label>
            <label>
              <span className="visually-hidden">To date</span>
              <input
                aria-label="To date"
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(event) => setToDate(event.target.value)}
              />
            </label>
            <button className="app-button app-button-secondary" type="submit">
              Search
            </button>
          </form>
        </div>
        {loading ? (
          <p className="table-message" role="status">
            Loading enquiries…
          </p>
        ) : !data?.enquiries.length ? (
          <div className="empty-state">
            <h3>{error ? 'Could not load enquiries' : 'No enquiries found'}</h3>
            <p>
              {error
                ? 'Check API and database availability, then retry.'
                : 'Try another search or status filter.'}
            </p>
            {error && (
              <button
                className="app-button app-button-secondary"
                type="button"
                onClick={() => setRefresh((value) => value + 1)}
              >
                Retry
              </button>
            )}
          </div>
        ) : (
          <div className="table-scroll enquiry-desktop-list">
            <table className="workflow-table enquiry-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Message</th>
                  <th>Created</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {data.enquiries.map((enquiry) => (
                  <tr key={enquiry.id}>
                    <td>{enquiry.name}</td>
                    <td>{enquiry.phone}</td>
                    <td>{enquiry.email}</td>
                    <td className="enquiry-message-cell">{enquiry.message}</td>
                    <td>{formatDate(enquiry.createdAt)}</td>
                    <td>
                      <span
                        className={`status-pill status-${enquiry.status.toLowerCase()}`}
                      >
                        <span />
                        {enquiry.status.charAt(0) +
                          enquiry.status.slice(1).toLowerCase()}
                      </span>
                    </td>
                    <td>
                      <button
                        className="table-open-link"
                        type="button"
                        onClick={() => void openEnquiry(enquiry.id)}
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && data?.enquiries.length ? (
          <div className="enquiry-mobile-list">
            {data.enquiries.map((enquiry) => (
              <article className="enquiry-mobile-card" key={enquiry.id}>
                <div className="enquiry-mobile-card-heading">
                  <div>
                    <h3>{enquiry.name}</h3>
                    <span>{formatDate(enquiry.createdAt)}</span>
                  </div>
                  <span
                    className={`status-pill status-${enquiry.status.toLowerCase()}`}
                  >
                    <span />
                    {enquiry.status.charAt(0) +
                      enquiry.status.slice(1).toLowerCase()}
                  </span>
                </div>
                <a href={`mailto:${enquiry.email}`}>{enquiry.email}</a>
                <a href={`tel:${enquiry.phone}`}>{enquiry.phone}</a>
                <p>{enquiry.message}</p>
                <button
                  className="table-open-link"
                  type="button"
                  onClick={() => void openEnquiry(enquiry.id)}
                >
                  Review enquiry
                </button>
              </article>
            ))}
          </div>
        ) : null}
      </section>

      {selected && (
        <section
          className="form-card enquiry-detail"
          aria-labelledby="detail-heading"
        >
          <div className="table-card-heading">
            <div>
              <h2 id="detail-heading">Enquiry from {selected.name}</h2>
              <p>
                Received {formatDate(selected.createdAt)} · {selected.email} ·{' '}
                {selected.phone}
              </p>
            </div>
            <button
              className="table-text-button"
              type="button"
              onClick={() => setSelected(null)}
            >
              Close
            </button>
          </div>
          <p className="enquiry-detail-message">{selected.message}</p>
          <label className="enquiry-detail-field">
            Status
            <select
              value={selected.status}
              onChange={(event) =>
                setSelected({
                  ...selected,
                  status: event.target.value as EnquiryStatus,
                })
              }
            >
              {statuses.map((value) => (
                <option key={value} value={value}>
                  {value.charAt(0) + value.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
          </label>
          <label className="enquiry-detail-field">
            Internal notes
            <textarea
              maxLength={10000}
              rows={5}
              value={selected.internalNotes}
              onChange={(event) =>
                setSelected({ ...selected, internalNotes: event.target.value })
              }
              placeholder="Private notes visible to administrators only"
            />
          </label>
          <div className="enquiry-detail-actions">
            <button
              className="app-button app-button-primary"
              type="button"
              disabled={saving}
              onClick={() => void saveEnquiry()}
            >
              {saving ? 'Saving…' : 'Save changes'}
            </button>
            <button
              className="app-button app-button-danger"
              type="button"
              disabled={saving}
              onClick={() => void deleteEnquiry()}
            >
              Delete enquiry
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest } from '../../../api-client';
import { isDemoMode } from '../../../demo-mode';
import type { WorkflowGraph } from '@nexus/shared';

type Trigger = 'manual' | 'form';

export default function NewWorkflowPage() {
  const router = useRouter();
  const [name, setName] = useState('Travel customer enquiry');
  const [description, setDescription] = useState('');
  const [trigger, setTrigger] = useState<Trigger>('form');
  const [formName, setFormName] = useState('Customer enquiry');
  const [customerName, setCustomerName] = useState('Alex Morgan');
  const [phone, setPhone] = useState('+1 555 010 0010');
  const [origin, setOrigin] = useState('New York');
  const [destination, setDestination] = useState('Lisbon');
  const [passengers, setPassengers] = useState('5');
  const [travelDate, setTravelDate] = useState('2027-06-15');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const hasUnsavedChanges =
    name !== 'Travel customer enquiry' ||
    description !== '' ||
    trigger !== 'form' ||
    formName !== 'Customer enquiry' ||
    customerName !== 'Alex Morgan' ||
    phone !== '+1 555 010 0010' ||
    origin !== 'New York' ||
    destination !== 'Lisbon' ||
    passengers !== '5' ||
    travelDate !== '2027-06-15';

  useEffect(() => {
    if (!hasUnsavedChanges || submitted) return;
    const warnBeforeLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warnBeforeLeave);
    return () => window.removeEventListener('beforeunload', warnBeforeLeave);
  }, [hasUnsavedChanges, submitted]);

  async function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const passengerCount = Number(passengers);
    const digits = phone.replace(/\D/g, '').length;
    if (!customerName.trim()) {
      setError('Enter a sample customer name.');
      return;
    }
    if (
      !/^[+()\d\s.-]{7,30}$/.test(phone.trim()) ||
      digits < 7 ||
      digits > 20
    ) {
      setError('Enter a valid sample phone number.');
      return;
    }
    if (!origin.trim() || !destination.trim()) {
      setError('Enter both a trip origin and destination.');
      return;
    }
    if (
      !Number.isInteger(passengerCount) ||
      passengerCount < 1 ||
      passengerCount > 50
    ) {
      setError('Passenger count must be a whole number between 1 and 50.');
      return;
    }
    const parsedDate = new Date(`${travelDate}T00:00:00.000Z`);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(travelDate) ||
      !Number.isFinite(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== travelDate
    ) {
      setError('Choose a valid travel date.');
      return;
    }
    if (!name.trim()) {
      setError('Enter a name for your workflow.');
      return;
    }
    setSubmitted(true);
    const graph: WorkflowGraph = {
      name: name.trim(),
      description: description.trim(),
      nodes: [
        {
          key: 'start',
          type: trigger === 'manual' ? 'trigger.manual' : 'trigger.form',
          label:
            trigger === 'manual'
              ? 'Manual start'
              : formName.trim() || 'Customer enquiry form',
          config:
            trigger === 'form'
              ? {
                  formName: formName.trim() || 'Customer enquiry',
                  sampleInput: {
                    name: customerName.trim(),
                    phone: phone.trim(),
                    origin: origin.trim(),
                    destination: destination.trim(),
                    tripType: 'Leisure',
                    passengers: passengerCount,
                    travelDate,
                  },
                }
              : {},
          positionX: 120,
          positionY: 40,
        },
        {
          key: 'save-lead',
          type: 'action.save-lead',
          label: 'Save validated lead',
          config: {},
          positionX: 120,
          positionY: 180,
        },
        {
          key: 'passenger-check',
          type: 'condition',
          label: 'Check group size',
          config: { field: 'passengers', operator: 'greater-than', value: 3 },
          positionX: 120,
          positionY: 320,
        },
        {
          key: 'follow-up',
          type: 'action.create-followup',
          label: 'Create group travel follow-up',
          config: { note: 'Contact this customer about group travel options.' },
          positionX: 120,
          positionY: 460,
        },
        {
          key: 'standard-enquiry',
          type: 'action.mock-notification',
          label: 'Simulate standard enquiry notice',
          config: { label: 'Standard enquiry received' },
          positionX: 420,
          positionY: 460,
        },
      ],
      edges: [
        { sourceKey: 'start', targetKey: 'save-lead' },
        { sourceKey: 'save-lead', targetKey: 'passenger-check' },
        { sourceKey: 'passenger-check', targetKey: 'follow-up', label: 'true' },
        {
          sourceKey: 'passenger-check',
          targetKey: 'standard-enquiry',
          label: 'false',
        },
      ],
    };
    setSaving(true);
    try {
      const result = await apiRequest<{ workflow: { id: string } }>(
        '/workflows',
        {
          method: 'POST',
          body: JSON.stringify(graph),
        },
      );
      router.push(`/app/workflows/${result.workflow.id}`);
    } catch (cause) {
      setSubmitted(false);
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not create the workflow.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="form-page">
      <div className="breadcrumbs">
        <Link href="/app/dashboard">Dashboard</Link>
        <span>/</span>
        <Link href="/app/workflows">Workflows</Link>
        <span>/</span>
        <span>New workflow</span>
      </div>
      <section className="page-heading form-page-heading">
        <div>
          <span className="eyebrow app-eyebrow">
            <span /> WORKFLOW BUILDER
          </span>
          <h1>Create a workflow</h1>
          <p>
            {isDemoMode
              ? 'Configure sample input and create an editable local demo graph.'
              : 'Start with a trigger and a useful customer enquiry graph.'}
          </p>
        </div>
        <span className="draft-indicator">
          <span /> NEW DRAFT
        </span>
      </section>
      {error && (
        <div className="app-alert app-alert-error" role="alert">
          {error}
        </div>
      )}
      <form className="workflow-form" onSubmit={saveDraft} noValidate>
        <section className="form-card" aria-labelledby="basics-heading">
          <div className="form-section-heading">
            <span className="form-section-number">01</span>
            <div>
              <h2 id="basics-heading">The basics</h2>
              <p>Give this workflow a clear name and starting point.</p>
            </div>
          </div>
          <div className="form-fields">
            <div className="field-group">
              <label htmlFor="workflow-name">
                Workflow name <span>*</span>
              </label>
              <input
                id="workflow-name"
                autoFocus
                required
                maxLength={160}
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-invalid={!name.trim()}
              />
              {!name.trim() && (
                <span className="field-error">
                  Enter a name for the workflow.
                </span>
              )}
              <span className="field-help">Maximum 160 characters.</span>
            </div>
            <div className="field-group">
              <label htmlFor="workflow-description">
                Description <span className="optional-label">Optional</span>
              </label>
              <textarea
                id="workflow-description"
                rows={3}
                maxLength={1000}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="What should this workflow help you do?"
              />
              <span className="field-help">
                {description.length}/1000 characters
              </span>
            </div>
            <fieldset className="field-group trigger-fieldset">
              <legend>Trigger type</legend>
              <span className="field-help">
                Choose a supported way to start this workflow.
              </span>
              <div className="trigger-options">
                {(['form', 'manual'] as Trigger[]).map((value) => (
                  <label
                    className={`trigger-option${trigger === value ? ' is-selected' : ''}`}
                    key={value}
                  >
                    <input
                      type="radio"
                      name="trigger"
                      value={value}
                      checked={trigger === value}
                      onChange={() => setTrigger(value)}
                    />
                    <span className="trigger-option-mark" aria-hidden="true">
                      {value === 'form' ? '▤' : '↗'}
                    </span>
                    <span>
                      <strong>
                        {value === 'form' ? 'Customer form' : 'Manual'}
                      </strong>
                      <small>
                        {value === 'form'
                          ? 'Accept a validated enquiry'
                          : 'Start an active workflow yourself'}
                      </small>
                    </span>
                    <span className="radio-indicator" aria-hidden="true" />
                  </label>
                ))}
              </div>
            </fieldset>
            {trigger === 'form' && (
              <div className="field-group">
                <label htmlFor="form-name">Form label</label>
                <input
                  id="form-name"
                  maxLength={120}
                  value={formName}
                  onChange={(event) => setFormName(event.target.value)}
                />
                <span className="field-help">
                  Form inputs are validated when a trigger is submitted.
                </span>
              </div>
            )}
          </div>
        </section>
        <section
          className="form-card enquiry-card"
          aria-labelledby="enquiry-heading"
        >
          <div className="form-section-heading">
            <span className="form-section-number">02</span>
            <div>
              <h2 id="enquiry-heading">Sample enquiry data</h2>
              <p>
                These local demo values are saved with the draft and are only
                evaluated when you explicitly run a test.
              </p>
            </div>
            <span className="preview-only-tag">SAMPLE INPUT</span>
          </div>
          <div className="enquiry-fields">
            <div className="field-group">
              <label htmlFor="sample-customer-name">Customer name</label>
              <input
                id="sample-customer-name"
                required
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
              />
            </div>
            <div className="field-group">
              <label htmlFor="sample-phone">Phone number</label>
              <input
                id="sample-phone"
                type="tel"
                required
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
              />
            </div>
            <div className="field-group">
              <label htmlFor="sample-origin">Trip origin</label>
              <input
                id="sample-origin"
                required
                value={origin}
                onChange={(event) => setOrigin(event.target.value)}
              />
            </div>
            <div className="field-group">
              <label htmlFor="sample-destination">Trip destination</label>
              <input
                id="sample-destination"
                required
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
              />
            </div>
            <div className="field-group">
              <label htmlFor="sample-passengers">Passenger count</label>
              <input
                id="sample-passengers"
                type="number"
                min={1}
                max={50}
                step={1}
                required
                value={passengers}
                onChange={(event) => setPassengers(event.target.value)}
              />
            </div>
            <div className="field-group">
              <label htmlFor="sample-date">Travel date</label>
              <input
                id="sample-date"
                type="date"
                required
                value={travelDate}
                onChange={(event) => setTravelDate(event.target.value)}
              />
            </div>
          </div>
        </section>
        <section
          className="form-card enquiry-card"
          aria-labelledby="graph-heading"
        >
          <div className="form-section-heading">
            <span className="form-section-number">03</span>
            <div>
              <h2 id="graph-heading">Included starter graph</h2>
              <p>Each node is editable after saving.</p>
            </div>
            <span className="preview-only-tag">5 NODES</span>
          </div>
          <ol className="starter-graph-list">
            <li>
              <span className="step-icon-trigger">↗</span>
              <span>
                <strong>
                  {trigger === 'form'
                    ? formName || 'Customer enquiry form'
                    : 'Manual start'}
                </strong>
                <small>Trigger — validates sample enquiry input</small>
              </span>
            </li>
            <li>
              <span className="step-icon-action">✳</span>
              <span>
                <strong>Save validated lead</strong>
                <small>
                  Action —{' '}
                  {isDemoMode
                    ? 'simulated lead save in browser demo'
                    : 'persist validated lead data'}
                </small>
              </span>
            </li>
            <li>
              <span className="step-icon-condition">◇</span>
              <span>
                <strong>Check group size</strong>
                <small>
                  Condition — route larger groups to the follow-up branch
                </small>
              </span>
            </li>
            <li>
              <span className="step-icon-action">✳</span>
              <span>
                <strong>Create group follow-up</strong>
                <small>True branch — simulated follow-up reminder</small>
              </span>
            </li>
            <li>
              <span className="step-icon-action">✳</span>
              <span>
                <strong>Standard enquiry notice</strong>
                <small>False branch — simulated notification only</small>
              </span>
            </li>
          </ol>
        </section>
        <div className="form-actions">
          <Link
            className="app-button app-button-secondary"
            href="/app/workflows"
            onClick={(event) => {
              if (
                hasUnsavedChanges &&
                !window.confirm('Discard these unsaved workflow details?')
              ) {
                event.preventDefault();
              }
            }}
          >
            Cancel
          </Link>
          <button
            className="app-button app-button-primary"
            type="submit"
            disabled={saving || !name.trim()}
          >
            {saving ? 'Saving…' : 'Save Draft'}{' '}
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </form>
    </div>
  );
}

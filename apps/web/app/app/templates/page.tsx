'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiRequest } from '../../api-client';
import type { WorkflowGraph } from '@nexus/shared';

const templates: Array<{
  name: string;
  description: string;
  category: string;
  build: () => WorkflowGraph;
}> = [
  {
    name: 'Travel customer enquiry',
    description:
      'Accept trip details, check passenger count, and safely save a validated lead.',
    category: 'Travel',
    build: () => ({
      name: 'Travel customer enquiry',
      description:
        'Capture and validate a travel enquiry before saving it as a lead.',
      nodes: [
        {
          key: 'start',
          type: 'trigger.form',
          label: 'Customer enquiry form',
          config: { formName: 'Travel enquiry' },
          positionX: 0,
          positionY: 0,
        },
        {
          key: 'passengers',
          type: 'condition',
          label: 'Check passenger count',
          config: { field: 'passengers', operator: 'greater-than', value: 0 },
          positionX: 0,
          positionY: 140,
        },
        {
          key: 'save-lead',
          type: 'action.save-lead',
          label: 'Save travel lead',
          config: {},
          positionX: 0,
          positionY: 280,
        },
      ],
      edges: [
        { sourceKey: 'start', targetKey: 'passengers' },
        { sourceKey: 'passengers', targetKey: 'save-lead', label: 'true' },
      ],
    }),
  },
  {
    name: 'Lead follow-up',
    description:
      'Save an enquiry and create a follow-up record with a clear next step.',
    category: 'Sales',
    build: () => ({
      name: 'Lead follow-up',
      description: 'Record a validated lead and create a follow-up reminder.',
      nodes: [
        {
          key: 'start',
          type: 'trigger.form',
          label: 'New lead form',
          config: {},
          positionX: 0,
          positionY: 0,
        },
        {
          key: 'save-lead',
          type: 'action.save-lead',
          label: 'Save lead',
          config: {},
          positionX: 0,
          positionY: 140,
        },
        {
          key: 'follow-up',
          type: 'action.create-followup',
          label: 'Create follow-up',
          config: { note: 'Contact this lead to discuss their enquiry' },
          positionX: 0,
          positionY: 280,
        },
      ],
      edges: [
        { sourceKey: 'start', targetKey: 'save-lead' },
        { sourceKey: 'save-lead', targetKey: 'follow-up' },
      ],
    }),
  },
  {
    name: 'Student registration',
    description:
      'Check a student registration form and mark its run data for review.',
    category: 'Education',
    build: () => ({
      name: 'Student registration',
      description:
        'Validate the student name and annotate the accepted registration.',
      nodes: [
        {
          key: 'start',
          type: 'trigger.form',
          label: 'Student registration form',
          config: {},
          positionX: 0,
          positionY: 0,
        },
        {
          key: 'student-name',
          type: 'condition',
          label: 'Check student name',
          config: { field: 'studentName', operator: 'exists' },
          positionX: 0,
          positionY: 140,
        },
        {
          key: 'mark-reviewed',
          type: 'action.update-data',
          label: 'Mark registration',
          config: { key: 'registrationStatus', value: 'submitted' },
          positionX: 0,
          positionY: 280,
        },
        {
          key: 'notice',
          type: 'action.mock-notification',
          label: 'Simulate confirmation',
          config: { label: 'Student registration received' },
          positionX: 0,
          positionY: 420,
        },
      ],
      edges: [
        { sourceKey: 'start', targetKey: 'student-name' },
        {
          sourceKey: 'student-name',
          targetKey: 'mark-reviewed',
          label: 'true',
        },
        { sourceKey: 'mark-reviewed', targetKey: 'notice' },
      ],
    }),
  },
];

export default function TemplatesPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [creating, setCreating] = useState('');

  async function createFromTemplate(template: (typeof templates)[number]) {
    setCreating(template.name);
    setError('');
    try {
      const result = await apiRequest<{ workflow: { id: string } }>(
        '/workflows',
        {
          method: 'POST',
          body: JSON.stringify(template.build()),
        },
      );
      router.push(`/app/workflows/${result.workflow.id}`);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not create workflow from template.',
      );
    } finally {
      setCreating('');
    }
  }

  return (
    <div className="dashboard-page">
      <section className="page-heading">
        <div>
          <span className="eyebrow app-eyebrow">
            <span /> STARTER LIBRARY
          </span>
          <h1>Templates</h1>
          <p>Choose a working graph to edit in your workspace.</p>
        </div>
        <Link className="app-button app-button-secondary" href="/app/workflows">
          View workflows
        </Link>
      </section>
      {error && (
        <div className="app-alert app-alert-error" role="alert">
          {error}
        </div>
      )}
      <section className="template-grid" aria-label="Workflow templates">
        {templates.map((template) => (
          <article className="template-card" key={template.name}>
            <span className="template-category">{template.category}</span>
            <h2>{template.name}</h2>
            <p>{template.description}</p>
            <span className="template-node-count">
              {template.build().nodes.length} editable nodes
            </span>
            <button
              className="app-button app-button-primary"
              type="button"
              disabled={Boolean(creating)}
              onClick={() => createFromTemplate(template)}
            >
              {creating === template.name ? 'Creating…' : 'Use this template →'}
            </button>
          </article>
        ))}
      </section>
    </div>
  );
}

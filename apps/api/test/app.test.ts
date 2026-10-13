import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { app } from '../src/app.js';

const testToken = 'phase-one-local-test-token';
const authorizationHeader = ['Bearer', testToken].join(' ');
const originalToken = process.env.NEXUS_API_TOKEN;
const originalSessionSecret = process.env.NEXUS_SESSION_SECRET;
const originalWebOrigin = process.env.NEXUS_WEB_ORIGIN;
const testWebOrigin = 'https://nexus-web.example.test';
let server: ReturnType<typeof app.listen>;
let baseUrl: string;

before(async () => {
  process.env.NEXUS_API_TOKEN = testToken;
  process.env.NEXUS_WEB_ORIGIN = testWebOrigin;
  server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Test server did not bind to a TCP address');
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  if (originalToken === undefined) {
    delete process.env.NEXUS_API_TOKEN;
  } else {
    process.env.NEXUS_API_TOKEN = originalToken;
  }
  if (originalSessionSecret === undefined) {
    delete process.env.NEXUS_SESSION_SECRET;
  } else {
    process.env.NEXUS_SESSION_SECRET = originalSessionSecret;
  }
  if (originalWebOrigin === undefined) {
    delete process.env.NEXUS_WEB_ORIGIN;
  } else {
    process.env.NEXUS_WEB_ORIGIN = originalWebOrigin;
  }
});

describe('API', () => {
  it('fails closed when session authentication is not configured', async () => {
    delete process.env.NEXUS_SESSION_SECRET;
    const response = await fetch(`${baseUrl}/api/workflows`);
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), {
      error:
        'Authentication is not configured. Set NEXUS_SESSION_SECRET to a random value of at least 32 bytes.',
    });
  });

  it('protects workflow API routes even when session signing is configured', async () => {
    process.env.NEXUS_SESSION_SECRET =
      'test-only-session-signing-secret-with-32-bytes';
    try {
      const response = await fetch(`${baseUrl}/api/workflows`);
      assert.equal(response.status, 401);
      assert.deepEqual(await response.json(), {
        error: 'Authentication required',
      });
    } finally {
      if (originalSessionSecret === undefined) {
        delete process.env.NEXUS_SESSION_SECRET;
      } else {
        process.env.NEXUS_SESSION_SECRET = originalSessionSecret;
      }
    }
  });

  it('does not expose registration when session authentication is unconfigured', async () => {
    delete process.env.NEXUS_SESSION_SECRET;
    const response = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'new-user@example.test',
        password: 'test-password-at-least-10',
      }),
    });
    assert.equal(response.status, 503);
  });

  it('rejects public enquiries with invalid contact details', async () => {
    const response = await fetch(`${baseUrl}/api/enquiries`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: '',
        email: 'not-an-email',
        phone: '12',
        message: 'short',
      }),
    });
    assert.equal(response.status, 400);
    assert.equal(
      (await response.json()).error,
      'Check the enquiry details and try again.',
    );
  });

  it('does not allow registration input to assign an administrator role', async () => {
    process.env.NEXUS_SESSION_SECRET =
      'test-only-session-signing-secret-with-32-bytes';
    try {
      const response = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email: 'self-promotion@example.test',
          password: 'test-password-at-least-10',
          name: 'Test User',
          role: 'ADMIN',
        }),
      });
      assert.equal(response.status, 400);
      assert.equal(
        (await response.json()).error,
        'Invalid registration details',
      );
    } finally {
      if (originalSessionSecret === undefined) {
        delete process.env.NEXUS_SESSION_SECRET;
      } else {
        process.env.NEXUS_SESSION_SECRET = originalSessionSecret;
      }
    }
  });

  it('protects enquiry administration behind authenticated sessions', async () => {
    process.env.NEXUS_SESSION_SECRET =
      'test-only-session-signing-secret-with-32-bytes';
    try {
      const response = await fetch(`${baseUrl}/api/admin/enquiries`);
      assert.equal(response.status, 401);
      assert.deepEqual(await response.json(), {
        error: 'Authentication required',
      });
    } finally {
      if (originalSessionSecret === undefined) {
        delete process.env.NEXUS_SESSION_SECRET;
      } else {
        process.env.NEXUS_SESSION_SECRET = originalSessionSecret;
      }
    }
  });

  it('serves an unauthenticated health check', async () => {
    const response = await fetch(`${baseUrl}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok' });
  });

  it('allows credentialed CORS only for the configured frontend origin', async () => {
    const preflight = await fetch(`${baseUrl}/api/workflows`, {
      method: 'OPTIONS',
      headers: {
        origin: testWebOrigin,
        'access-control-request-method': 'POST',
      },
    });
    assert.equal(preflight.status, 204);
    assert.equal(
      preflight.headers.get('access-control-allow-origin'),
      testWebOrigin,
    );
    assert.equal(
      preflight.headers.get('access-control-allow-credentials'),
      'true',
    );

    const disallowed = await fetch(`${baseUrl}/health`, {
      headers: { origin: 'https://untrusted.example.test' },
    });
    assert.equal(disallowed.status, 200);
    assert.equal(disallowed.headers.get('access-control-allow-origin'), null);
  });

  it('requires server-side authorization for workflow validation', async () => {
    const response = await fetch(`${baseUrl}/api/workflows/validate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'sample',
        actions: [{ type: 'delay', milliseconds: 100 }],
      }),
    });
    assert.equal(response.status, 401);
  });

  it('fails closed when workflow validation is not configured', async () => {
    delete process.env.NEXUS_API_TOKEN;

    try {
      const response = await fetch(`${baseUrl}/api/workflows/validate`, {
        method: 'POST',
        headers: {
          authorization: `******`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          name: 'sample',
          actions: [{ type: 'delay', milliseconds: 100 }],
        }),
      });

      assert.equal(response.status, 503);
      assert.deepEqual(await response.json(), {
        error: 'Workflow validation is not configured',
      });
    } finally {
      process.env.NEXUS_API_TOKEN = testToken;
    }
  });

  it('validates allowlisted actions without executing them', async () => {
    const response = await fetch(`${baseUrl}/api/workflows/validate`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${testToken}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        name: 'sample',
        actions: [{ type: 'delay', milliseconds: 100 }],
      }),
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      valid: true,
      workflow: {
        name: 'sample',
        actions: [{ type: 'delay', milliseconds: 100 }],
      },
      executed: false,
    });
  });

  it('rejects unknown actions and extra properties', async () => {
    const response = await fetch(`${baseUrl}/api/workflows/validate`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${testToken}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        name: 'sample',
        actions: [{ type: 'run-code', code: 'not allowed' }],
      }),
    });
    assert.equal(response.status, 400);
  });

  it('returns validation issues for invalid workflow definitions', async () => {
    const response = await fetch(`${baseUrl}/api/workflows/validate`, {
      method: 'POST',
      headers: {
        authorization: authorizationHeader,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ name: '', actions: [] }),
    });

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
      error: 'Invalid workflow definition',
      issues: [
        {
          path: ['name'],
          message: 'String must contain at least 1 character(s)',
        },
        {
          path: ['actions'],
          message: 'Array must contain at least 1 element(s)',
        },
      ],
    });
  });

  it('returns a clear error for malformed JSON', async () => {
    const response = await fetch(`${baseUrl}/api/workflows/validate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"name":',
    });

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
      error: 'Malformed JSON request body',
    });
  });

  it('rejects request bodies above the configured size limit', async () => {
    const response = await fetch(`${baseUrl}/api/workflows/validate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ data: 'x'.repeat(32 * 1024) }),
    });

    assert.equal(response.status, 413);
    assert.deepEqual(await response.json(), {
      error: 'Request body exceeds 32kb limit',
    });
  });
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Response } from 'express';
import {
  hashPassword,
  requireAdmin,
  verifyPassword,
  type AuthenticatedRequest,
  type Identity,
} from '../src/auth.js';

describe('password hashing', () => {
  it('stores a salted scrypt hash and verifies only the original password', async () => {
    const password = 'correct horse battery staple';
    const encoded = await hashPassword(password);
    assert.notEqual(encoded, password);
    assert.match(encoded, /^scrypt\$[^$]+\$[^$]+$/);
    assert.equal(await verifyPassword(password, encoded), true);
    assert.equal(await verifyPassword('incorrect password', encoded), false);
  });

  function checkAdmin(role: Identity['role']) {
    const request = {
      identity: {
        userId: 'user-id',
        organizationId: 'organization-id',
        email: 'user@example.test',
        name: 'User',
        role,
      },
    } as AuthenticatedRequest;
    const responseState: { status?: number; body?: unknown } = {};
    const response = {
      status(code: number) {
        responseState.status = code;
        return this;
      },
      json(body: unknown) {
        responseState.body = body;
        return this;
      },
    } as Response;
    let continued = false;
    requireAdmin(request, response, () => {
      continued = true;
    });
    return { continued, responseState };
  }

  describe('administrator authorization', () => {
    it('denies ordinary users with an actionable forbidden response', () => {
      const result = checkAdmin('USER');
      assert.equal(result.continued, false);
      assert.equal(result.responseState.status, 403);
      assert.deepEqual(result.responseState.body, {
        error: 'Administrator access required.',
      });
    });

    it('allows the server-resolved administrator role', () => {
      const result = checkAdmin('ADMIN');
      assert.equal(result.continued, true);
      assert.equal(result.responseState.status, undefined);
    });
  });
});

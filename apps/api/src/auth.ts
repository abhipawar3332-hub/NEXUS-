import {
  createHmac,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from 'node:crypto';
import { promisify } from 'node:util';
import type { NextFunction, Request, Response } from 'express';
import { getPrisma } from '@nexus/database';

const scrypt = promisify(scryptCallback);
const cookieName = 'nexus_session';
const sessionLifetimeSeconds = 60 * 60 * 24 * 7;

export type Identity = {
  userId: string;
  organizationId: string;
  email: string;
  name: string | null;
  role: 'USER' | 'ADMIN';
};

export type AuthenticatedRequest = Request & {
  identity?: Identity;
};

function sessionSecret(): string | undefined {
  const secret = process.env.NEXUS_SESSION_SECRET;
  return secret && Buffer.byteLength(secret) >= 32 ? secret : undefined;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt$${salt.toString('base64url')}$${derived.toString('base64url')}`;
}

export async function verifyPassword(
  password: string,
  encoded: string,
): Promise<boolean> {
  const [algorithm, saltText, hashText, extra] = encoded.split('$');
  if (algorithm !== 'scrypt' || !saltText || !hashText || extra) return false;
  const salt = Buffer.from(saltText, 'base64url');
  const expected = Buffer.from(hashText, 'base64url');
  if (salt.length !== 16 || expected.length !== 64) return false;
  const supplied = (await scrypt(password, salt, expected.length)) as Buffer;
  return timingSafeEqual(supplied, expected);
}

export function setSessionCookie(
  response: Response,
  userId: string,
  request?: Request,
): boolean {
  const secret = sessionSecret();
  if (!secret) return false;
  const expires = Math.floor(Date.now() / 1000) + sessionLifetimeSeconds;
  const payload = `${userId}.${expires}`;
  const signature = createHmac('sha256', secret)
    .update(payload)
    .digest('base64url');
  const isSecure =
    process.env.NODE_ENV === 'production' ||
    Boolean(request?.secure);
  const secure = isSecure ? '; Secure' : '';
  response.setHeader(
    'Set-Cookie',
    `${cookieName}=${payload}.${signature}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${sessionLifetimeSeconds}${secure}`,
  );
  return true;
}

export function clearSessionCookie(response: Response, request?: Request): void {
  const isSecure =
    process.env.NODE_ENV === 'production' ||
    Boolean(request?.secure);
  const secure = isSecure ? '; Secure' : '';
  response.setHeader(
    'Set-Cookie',
    `${cookieName}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`,
  );
}

function sessionUserId(request: Request): string | undefined {
  const secret = sessionSecret();
  if (!secret) return undefined;
  const cookie = request
    .get('cookie')
    ?.split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${cookieName}=`))
    ?.slice(cookieName.length + 1);
  if (!cookie) return undefined;
  const [userId, expiresText, signature, extra] = cookie.split('.');
  if (!userId || !expiresText || !signature || extra) return undefined;
  const expires = Number(expiresText);
  if (
    !Number.isSafeInteger(expires) ||
    expires < Math.floor(Date.now() / 1000)
  ) {
    return undefined;
  }
  const payload = `${userId}.${expiresText}`;
  const expected = createHmac('sha256', secret).update(payload).digest();
  const supplied = Buffer.from(signature, 'base64url');
  if (
    expected.length !== supplied.length ||
    !timingSafeEqual(expected, supplied)
  ) {
    return undefined;
  }
  return userId;
}

async function attachIdentity(request: Request): Promise<boolean> {
  const userId = sessionUserId(request);
  if (!userId) return false;
  const membership = await getPrisma().membership.findFirst({
    where: { userId },
    orderBy: { createdAt: 'asc' },
    select: {
      organizationId: true,
      user: {
        select: { id: true, email: true, name: true, role: true },
      },
    },
  });
  if (!membership) return false;
  (request as AuthenticatedRequest).identity = {
    userId: membership.user.id,
    organizationId: membership.organizationId,
    email: membership.user.email,
    name: membership.user.name,
    role: membership.user.role,
  };
  return true;
}

export async function optionalSession(
  request: Request,
  _response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await attachIdentity(request);
    next();
  } catch (error) {
    next(error);
  }
}

export async function requireSession(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  if (!sessionSecret()) {
    response.status(503).json({
      error:
        'Authentication is not configured. Set NEXUS_SESSION_SECRET to a random value of at least 32 bytes.',
    });
    return;
  }
  try {
    if (!(await attachIdentity(request))) {
      clearSessionCookie(response);
      response.status(401).json({ error: 'Authentication required' });
      return;
    }
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  if ((request as AuthenticatedRequest).identity?.role !== 'ADMIN') {
    response.status(403).json({ error: 'Administrator access required.' });
    return;
  }
  next();
}

export function sessionConfigured(): boolean {
  return Boolean(sessionSecret());
}

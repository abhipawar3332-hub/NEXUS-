import { config } from 'dotenv';
import { resolve } from 'node:path';
import { getPrisma } from '../src/client.js';

if (!process.env.DATABASE_URL) {
  config({
    path: resolve(process.cwd(), '..', '..', 'packages', 'database', '.env'),
  });
}

const email = process.argv[2]?.trim().toLowerCase();
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  throw new Error('Usage: npm run admin:promote -- <existing-account-email>');
}
if (process.env.NEXUS_CONFIRM_ADMIN_PROMOTION !== 'PROMOTE_EXISTING_ACCOUNT') {
  throw new Error(
    'Set NEXUS_CONFIRM_ADMIN_PROMOTION=PROMOTE_EXISTING_ACCOUNT to confirm this local operator action.',
  );
}

const prisma = getPrisma();
try {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, role: true },
  });
  if (!user) throw new Error('No existing account was found for that email.');
  const membership = await prisma.membership.findFirst({
    where: { userId: user.id },
    select: { id: true },
  });
  if (!membership) {
    throw new Error(
      'The account needs a workspace membership before promotion.',
    );
  }
  if (user.role === 'ADMIN') {
    console.log('The account already has administrator access.');
  } else {
    await prisma.user.update({
      where: { id: user.id },
      data: { role: 'ADMIN' },
    });
    console.log('Administrator access granted to the existing account.');
  }
} finally {
  await prisma.$disconnect();
}

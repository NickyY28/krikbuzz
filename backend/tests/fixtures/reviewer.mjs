// Create temporary local accounts for manual review. Never point this at a hosted database.
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
const url = new URL(process.env.DATABASE_URL);
if (
  process.env.NODE_ENV === 'production' ||
  !['localhost', '127.0.0.1'].includes(url.hostname) ||
  url.port !== '55432' ||
  url.pathname !== '/krikbuzz'
) {
  throw new Error('Use the local Docker Compose database on port 55432.');
}
const db = new PrismaClient();
try {
  for (const role of ['fan', 'admin']) {
    const email = 'review-' + role + '@example.invalid';
    const id = 'local-review-' + role;
    if (process.argv.includes('--clean')) {
      await db.user.deleteMany({ where: { id, email } });
      continue;
    }
    const password = randomBytes(18).toString('base64url');
    const passwordHash = await bcrypt.hash(password, 12);
    await db.user.upsert({
      where: { id },
      create: { id, email, name: 'Review ' + role, passwordHash, role },
      update: { passwordHash },
    });
    console.log(role, email, password);
  }
} finally {
  await db.$disconnect();
}

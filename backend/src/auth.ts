import { Router, type RequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { db } from './live.js';

export function signingKey() {
  return z
    .string()
    .min(32, 'Configure JWT_SECRET in backend/.env')
    .parse(process.env.JWT_SECRET);
}
const credentials = z.object({
  email: z.string().trim().email().max(254).toLowerCase(),
  password: z
    .string()
    .min(8)
    .refine((s) => Buffer.byteLength(s) <= 72),
});
const signup = credentials.extend({ name: z.string().trim().min(1).max(40) });
const fields = { id: true, name: true, email: true, role: true } as const;
function session(user: {
  id: string;
  email: string;
  name: string;
  role: string;
}) {
  return {
    user,
    token: jwt.sign({}, signingKey(), {
      algorithm: 'HS256',
      subject: user.id,
      expiresIn: '12h',
    }),
  };
}
export const auth = Router();
auth.post('/signup', async (req, res) => {
  const parsed = signup.safeParse(req.body);
  if (!parsed.success)
    return res
      .status(400)
      .send(
        'Enter a name, valid email and password of at least 8 characters (max 72 bytes).',
      );
  const { email, name, password } = parsed.data;
  try {
    const user = await db.user.create({
      data: { name, email, passwordHash: await bcrypt.hash(password, 12) },
      select: fields,
    });
    res.status(201).json(session(user));
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    )
      return res.status(409).send('Email already registered. Try signing in.');
    throw error;
  }
});
auth.post('/login', async (req, res) => {
  const parsed = credentials.safeParse(req.body);
  if (!parsed.success)
    return res.status(401).send('Invalid email or password.');
  const record = await db.user.findUnique({
    where: { email: parsed.data.email },
  });
  if (
    !record ||
    !(await bcrypt.compare(parsed.data.password, record.passwordHash))
  )
    return res.status(401).send('Invalid email or password.');
  const { id, name, email, role } = record;
  res.json(session({ id, name, email, role }));
});
export const requireUser: RequestHandler = async (req, res, next) => {
  const token = /^Bearer (\S+)$/i.exec(req.get('authorization') ?? '')?.[1];
  if (!token) return res.sendStatus(401);
  let id: string;
  try {
    const claims = jwt.verify(token, signingKey(), { algorithms: ['HS256'] });
    if (typeof claims === 'string' || typeof claims.sub !== 'string')
      return res.sendStatus(401);
    id = claims.sub;
  } catch {
    return res.sendStatus(401);
  }
  const user = await db.user.findUnique({ where: { id }, select: fields });
  if (!user) return res.sendStatus(401);
  res.locals.user = user;
  next();
};
auth.get('/me', requireUser, (_, res) => res.json(res.locals.user));

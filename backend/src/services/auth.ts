import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '#src/config.js';
import { prisma } from '#src/db.js';
import { HttpError } from '#src/middleware/error.js';
import type { RegisterInput } from '#src/schemas/auth.js';

export type PublicUser = { id: string; email: string; name: string };

const BCRYPT_COST = 10;
const PRISMA_UNIQUE_VIOLATION = 'P2002';
// Precomputed cost-10 hash compared against when the email is unknown, so login
// takes about as long for unknown and known emails (no timing enumeration).
const DUMMY_HASH = '$2b$10$sf7x54Cg2BGYP5mQ8RV1d./ngbEMlkWRY6l.25gd1DGc55o/vmzLy';

function toPublic(user: PublicUser): PublicUser {
  return { id: user.id, email: user.email, name: user.name };
}

export async function register(input: RegisterInput): Promise<PublicUser> {
  const password = await bcrypt.hash(input.password, BCRYPT_COST);
  try {
    const user = await prisma.user.create({
      data: { email: input.email, name: input.name, password },
    });
    return toPublic(user);
  } catch (err) {
    if ((err as { code?: string }).code === PRISMA_UNIQUE_VIOLATION) {
      throw new HttpError(409, 'Email already registered');
    }
    throw err;
  }
}

export async function login(email: string, password: string): Promise<PublicUser> {
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, 'Invalid email or password');
  return toPublic(user);
}

export async function getPublicUser(id: string): Promise<PublicUser | null> {
  const user = await prisma.user.findUnique({ where: { id } });
  return user ? toPublic(user) : null;
}

export function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, config.jwtSecret, { expiresIn: '7d' });
}

export function verifyToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    return typeof payload === 'object' && typeof payload.sub === 'string' ? payload.sub : null;
  } catch {
    return null;
  }
}

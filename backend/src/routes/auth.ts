import { Router } from 'express';
import type { Response } from 'express';
import { config } from '#src/config.js';
import { requireAuth } from '#src/middleware/auth.js';
import { HttpError } from '#src/middleware/error.js';
import { loginSchema, registerSchema } from '#src/schemas/auth.js';
import * as auth from '#src/services/auth.js';

export const authRouter = Router();

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: config.cookieSecure,
  path: '/',
} as const;

function setAuthCookie(res: Response, userId: string): void {
  res.cookie('token', auth.signToken(userId), {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

authRouter.post('/register', async (req, res) => {
  const input = registerSchema.parse(req.body);
  const user = await auth.register(input);
  setAuthCookie(res, user.id);
  res.status(201).json({ user });
});

authRouter.post('/login', async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const user = await auth.login(email, password);
  setAuthCookie(res, user.id);
  res.json({ user });
});

authRouter.post('/logout', (_req, res) => {
  res.clearCookie('token', cookieOptions);
  res.status(204).end();
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await auth.getPublicUser(req.userId!);
  if (!user) throw new HttpError(401, 'Unauthorized');
  res.json({ user });
});

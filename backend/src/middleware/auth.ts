import type { RequestHandler } from 'express';
import { verifyToken } from '#src/services/auth.js';
import { HttpError } from './error.js';

declare module 'express-serve-static-core' {
  interface Request {
    userId?: string;
  }
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  const token: unknown = req.cookies?.token;
  const userId = typeof token === 'string' ? verifyToken(token) : null;
  if (!userId) {
    next(new HttpError(401, 'Unauthorized'));
    return;
  }
  req.userId = userId;
  next();
};

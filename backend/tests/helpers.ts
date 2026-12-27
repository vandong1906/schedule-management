import type express from 'express';
import supertest from 'supertest';
import { prisma } from '#src/db.js';

export async function resetDb(): Promise<void> {
  await prisma.task.deleteMany();
  await prisma.user.deleteMany();
}

export async function registerAndLogin(
  app: express.Express,
  email = 'user@example.com',
): Promise<{ agent: supertest.Agent; user: { id: string; email: string } }> {
  const agent = supertest.agent(app);
  const res = await agent
    .post('/api/auth/register')
    .send({ email, password: 'password123', name: 'Test User' });
  if (res.status !== 201) {
    throw new Error(`registerAndLogin failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return { agent, user: res.body.user };
}

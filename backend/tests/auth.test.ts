import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '#src/app.js';
import { registerAndLogin, resetDb } from './helpers.js';

const creds = { email: 'a@example.com', password: 'password123', name: 'Ann' };

describe('auth', () => {
  const app = createApp();
  beforeEach(resetDb);

  it('register returns 201, public user and an httpOnly token cookie', async () => {
    const res = await request(app).post('/api/auth/register').send(creds);
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('a@example.com');
    expect(res.body.user).not.toHaveProperty('password');
    const cookies = res.headers['set-cookie'] as unknown as string[];
    expect(cookies.some((c) => c.startsWith('token=') && /httponly/i.test(c))).toBe(true);
  });

  it('register same email twice returns 409', async () => {
    await request(app).post('/api/auth/register').send(creds);
    const res = await request(app).post('/api/auth/register').send(creds);
    expect(res.status).toBe(409);
  });

  it('register with a short password returns 400 with details', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...creds, password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.details).toBeDefined();
  });

  it('login succeeds with correct credentials and sets cookie', async () => {
    await request(app).post('/api/auth/register').send(creds);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: creds.email, password: creds.password });
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('a@example.com');
    expect((res.headers['set-cookie'] as unknown as string[])[0]).toMatch(/^token=/);
  });

  it('login with wrong password or unknown email returns the same 401', async () => {
    await request(app).post('/api/auth/register').send(creds);
    const wrong = await request(app)
      .post('/api/auth/login')
      .send({ email: creds.email, password: 'wrong-password' });
    const unknown = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'password123' });
    for (const res of [wrong, unknown]) {
      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Invalid email or password');
    }
  });

  it('GET /me returns the logged-in user', async () => {
    const { agent, user } = await registerAndLogin(app);
    const res = await agent.get('/api/auth/me');
    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(user.id);
  });

  it('GET /me rejects missing, garbage and expired tokens with 401', async () => {
    const { user } = await registerAndLogin(app);
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set('Cookie', 'token=garbage')).status).toBe(
      401,
    );
    const expired = jwt.sign({ sub: user.id }, process.env.JWT_SECRET!, { expiresIn: -1 });
    expect((await request(app).get('/api/auth/me').set('Cookie', `token=${expired}`)).status).toBe(
      401,
    );
  });

  it('logout clears the cookie', async () => {
    const { agent } = await registerAndLogin(app);
    expect((await agent.post('/api/auth/logout')).status).toBe(204);
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });
});

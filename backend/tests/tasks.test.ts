import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '#src/app.js';
import { HttpError } from '#src/middleware/error.js';
import { prisma } from '#src/db.js';
import * as taskService from '#src/services/task.js';
import { registerAndLogin, resetDb } from './helpers.js';

const range = '?from=2027-01-04T00:00:00Z&to=2027-01-05T00:00:00Z';

describe('tasks', () => {
  const app = createApp();
  beforeEach(resetDb);

  it('rejects unauthenticated list', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(401);
  });

  it('creates with defaults, lists as unscheduled, not in range', async () => {
    const { agent } = await registerAndLogin(app);
    const res = await agent.post('/api/tasks').send({ title: 'Read' });
    expect(res.status).toBe(201);
    expect(res.body.task).toMatchObject({
      title: 'Read',
      status: 'TODO',
      priority: 'MEDIUM',
      startAt: null,
    });
    const un = await agent.get('/api/tasks/unscheduled');
    expect(un.body.tasks.map((t: { id: string }) => t.id)).toContain(res.body.task.id);
    const ranged = await agent.get(`/api/tasks${range}`);
    expect(ranged.body.tasks).toHaveLength(0);
  });

  it('rejects empty title', async () => {
    const { agent } = await registerAndLogin(app);
    const res = await agent.post('/api/tasks').send({ title: '' });
    expect(res.status).toBe(400);
  });

  it('rejects startAt only and endAt <= startAt', async () => {
    const { agent } = await registerAndLogin(app);
    const a = await agent.post('/api/tasks').send({ title: 'x', startAt: '2027-01-04T09:00:00Z' });
    expect(a.status).toBe(400);
    const b = await agent.post('/api/tasks').send({
      title: 'x',
      startAt: '2027-01-04T09:00:00Z',
      endAt: '2027-01-04T09:00:00Z',
    });
    expect(b.status).toBe(400);
  });

  it('schedules, validates merged times, and unschedules', async () => {
    const { agent } = await registerAndLogin(app);
    const created = await agent.post('/api/tasks').send({ title: 'x' });
    const id = created.body.task.id as string;

    const sched = await agent.patch(`/api/tasks/${id}`).send({
      startAt: '2027-01-04T09:00:00Z',
      endAt: '2027-01-04T10:00:00Z',
    });
    expect(sched.status).toBe(200);
    expect(sched.body.task.startAt).toBe('2027-01-04T09:00:00.000Z');
    const un = await agent.get('/api/tasks/unscheduled');
    expect(un.body.tasks).toHaveLength(0);

    const bad = await agent.patch(`/api/tasks/${id}`).send({ endAt: '2027-01-04T08:00:00Z' });
    expect(bad.status).toBe(400);

    const unsched = await agent.patch(`/api/tasks/${id}`).send({ startAt: null, endAt: null });
    expect(unsched.status).toBe(200);
    expect(unsched.body.task.startAt).toBeNull();
    const un2 = await agent.get('/api/tasks/unscheduled');
    expect(un2.body.tasks).toHaveLength(1);
  });

  it('updates status and rejects invalid status', async () => {
    const { agent } = await registerAndLogin(app);
    const { body } = await agent.post('/api/tasks').send({ title: 'x' });
    const ok = await agent.patch(`/api/tasks/${body.task.id}`).send({ status: 'DONE' });
    expect(ok.status).toBe(200);
    expect(ok.body.task.status).toBe('DONE');
    const bad = await agent.patch(`/api/tasks/${body.task.id}`).send({ status: 'LATER' });
    expect(bad.status).toBe(400);
  });

  it('range filter returns overlapping tasks only', async () => {
    const { agent } = await registerAndLogin(app);
    await agent.post('/api/tasks').send({
      title: 'overlap',
      startAt: '2027-01-03T23:00:00Z',
      endAt: '2027-01-04T01:00:00Z',
    });
    await agent.post('/api/tasks').send({
      title: 'outside',
      startAt: '2027-01-06T09:00:00Z',
      endAt: '2027-01-06T10:00:00Z',
    });
    const res = await agent.get(`/api/tasks${range}`);
    expect(res.body.tasks.map((t: { title: string }) => t.title)).toEqual(['overlap']);
  });

  it('isolates users: list, patch, delete', async () => {
    const a = await registerAndLogin(app, 'a@example.com');
    const b = await registerAndLogin(app, 'b@example.com');
    const { body } = await a.agent.post('/api/tasks').send({ title: 'mine' });
    const id = body.task.id as string;
    const list = await b.agent.get('/api/tasks');
    expect(list.body.tasks).toHaveLength(0);
    expect((await b.agent.patch(`/api/tasks/${id}`).send({ title: 'hack' })).status).toBe(404);
    expect((await b.agent.delete(`/api/tasks/${id}`)).status).toBe(404);
    const still = await a.agent.get('/api/tasks');
    expect(still.body.tasks[0].title).toBe('mine');
  });

  it('malformed id → 404', async () => {
    const { agent } = await registerAndLogin(app);
    const res = await agent.patch('/api/tasks/not-a-uuid').send({ title: 'x' });
    expect(res.status).toBe(404);
  });

  it('deletes own task then 404s', async () => {
    const { agent } = await registerAndLogin(app);
    const { body } = await agent.post('/api/tasks').send({ title: 'x' });
    expect((await agent.delete(`/api/tasks/${body.task.id}`)).status).toBe(204);
    expect((await agent.patch(`/api/tasks/${body.task.id}`).send({ title: 'y' })).status).toBe(404);
  });

  it('normalizes and validates labels', async () => {
    const { agent } = await registerAndLogin(app);
    const ok = await agent
      .post('/api/tasks')
      .send({ title: 'x', labels: [' Study', 'study', 'Document'] });
    expect(ok.status).toBe(201);
    expect(ok.body.task.labels).toEqual(['study', 'document']);
    const patched = await agent
      .patch(`/api/tasks/${ok.body.task.id}`)
      .send({ labels: ['A', 'a ', 'b'] });
    expect(patched.body.task.labels).toEqual(['a', 'b']);
    const many = await agent
      .post('/api/tasks')
      .send({ title: 'x', labels: Array.from({ length: 11 }, (_, i) => `l${i}`) });
    expect(many.status).toBe(400);
    const long = await agent.post('/api/tasks').send({ title: 'x', labels: ['a'.repeat(31)] });
    expect(long.status).toBe(400);
  });

  it('filters by labels', async () => {
    const { agent } = await registerAndLogin(app);
    await agent.post('/api/tasks').send({ title: 's', labels: ['study'] });
    await agent.post('/api/tasks').send({ title: 'd', labels: ['document'] });
    await agent.post('/api/tasks').send({ title: 'n', labels: ['other'] });
    const one = await agent.get('/api/tasks?labels=study');
    expect(one.body.tasks.map((t: { title: string }) => t.title)).toEqual(['s']);
    const two = await agent.get('/api/tasks?labels=Study,document');
    expect(two.body.tasks.map((t: { title: string }) => t.title).sort()).toEqual(['d', 's']);
  });

  it('open=true adds unfinished work and what was finished since `from`', async () => {
    const { agent, user } = await registerAndLogin(app);
    const add = (title: string, start: string | null, status: 'TODO' | 'DONE', updated: string) => {
      const startAt = start ? new Date(start) : null;
      const endAt = startAt ? new Date(startAt.getTime() + 3_600_000) : null;
      const updatedAt = new Date(updated);
      return prisma.task.create({
        data: { userId: user.id, title, startAt, endAt, status, updatedAt },
      });
    };
    const old = '2026-12-01T00:00:00Z';
    const now = '2027-01-04T12:00:00Z';
    await add('in range', '2027-01-04T09:00:00Z', 'TODO', old);
    await add('in range, done', '2027-01-04T10:00:00Z', 'DONE', old);
    await add('overdue', '2026-12-20T09:00:00Z', 'TODO', old);
    await add('unscheduled', null, 'TODO', old);
    await add('old, done today', '2026-12-20T09:00:00Z', 'DONE', now);
    await add('old, done long ago', '2026-12-20T09:00:00Z', 'DONE', old);
    await add('unscheduled, done long ago', null, 'DONE', old);
    await add('later', '2027-02-01T09:00:00Z', 'TODO', now);

    const titles = async (query: string) => {
      const res = await agent.get(`/api/tasks${query}`);
      return res.body.tasks.map((t: { title: string }) => t.title).sort();
    };
    expect(await titles(`${range}&open=true`)).toEqual([
      'in range',
      'in range, done',
      'old, done today',
      'overdue',
      'unscheduled',
    ]);
    expect(await titles(range)).toEqual(['in range', 'in range, done']);
  });

  it('lists distinct sorted labels scoped to the user', async () => {
    const a = await registerAndLogin(app, 'a@example.com');
    const b = await registerAndLogin(app, 'b@example.com');
    await a.agent.post('/api/tasks').send({ title: '1', labels: ['study', 'document'] });
    await a.agent.post('/api/tasks').send({ title: '2', labels: ['study'] });
    await b.agent.post('/api/tasks').send({ title: '3', labels: ['secret'] });
    const res = await a.agent.get('/api/labels');
    expect(res.status).toBe(200);
    expect(res.body.labels).toEqual(['document', 'study']);
  });

  it('PATCH startAt null alone on a scheduled task → 400; title alone → 200', async () => {
    const { agent } = await registerAndLogin(app);
    const { body } = await agent.post('/api/tasks').send({
      title: 'x',
      startAt: '2027-01-04T09:00:00Z',
      endAt: '2027-01-04T10:00:00Z',
    });
    const bad = await agent.patch(`/api/tasks/${body.task.id}`).send({ startAt: null });
    expect(bad.status).toBe(400);
    const ok = await agent.patch(`/api/tasks/${body.task.id}`).send({ title: 'renamed' });
    expect(ok.status).toBe(200);
    expect(ok.body.task.title).toBe('renamed');
  });

  it('searches own tasks by title, newest first, ignoring case', async () => {
    const a = await registerAndLogin(app, 'a@example.com');
    const b = await registerAndLogin(app, 'b@example.com');
    for (const title of ['Gym legs', 'Read', 'Morning GYM']) {
      await a.agent.post('/api/tasks').send({ title });
    }
    await b.agent.post('/api/tasks').send({ title: 'Gym of b' });
    const res = await a.agent.get('/api/tasks/search?q=%20gym%20');
    expect(res.status).toBe(200);
    expect(res.body.tasks.map((t: { title: string }) => t.title)).toEqual([
      'Morning GYM',
      'Gym legs',
    ]);
  });

  it('search treats % and _ as plain text', async () => {
    const { agent } = await registerAndLogin(app);
    await agent.post('/api/tasks').send({ title: 'Reach 100% goal' });
    await agent.post('/api/tasks').send({ title: 'Reach 100 goals' });
    const res = await agent.get('/api/tasks/search').query({ q: '0%' });
    expect(res.body.tasks).toHaveLength(1);
    const none = await agent.get('/api/tasks/search').query({ q: '_' });
    expect(none.body.tasks).toHaveLength(0);
  });

  it('search returns at most 8 tasks and rejects an empty text', async () => {
    const { agent } = await registerAndLogin(app);
    for (let i = 0; i < 9; i++) await agent.post('/api/tasks').send({ title: `Gym ${i}` });
    const res = await agent.get('/api/tasks/search?q=gym');
    expect(res.body.tasks).toHaveLength(8);
    expect((await agent.get('/api/tasks/search?q=%20')).status).toBe(400);
    expect((await agent.get('/api/tasks/search')).status).toBe(400);
  });

  it('service maps vanished or foreign rows to 404 HttpError', async () => {
    const a = await registerAndLogin(app, 'a@example.com');
    const b = await registerAndLogin(app, 'b@example.com');
    const { body } = await a.agent.post('/api/tasks').send({ title: 'x' });
    const id = body.task.id as string;
    await expect(taskService.updateTask(b.user.id, id, { title: 'y' })).rejects.toMatchObject({
      status: 404,
    });
    await a.agent.delete(`/api/tasks/${id}`);
    const update = taskService.updateTask(a.user.id, id, { title: 'y' });
    await expect(update).rejects.toBeInstanceOf(HttpError);
    await expect(update).rejects.toMatchObject({ status: 404, message: 'Task not found' });
    await expect(taskService.deleteTask(a.user.id, id)).rejects.toMatchObject({ status: 404 });
  });
});

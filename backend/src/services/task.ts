import type { Task } from '#src/generated/prisma/client.js';
import { prisma } from '#src/db.js';
import { HttpError } from '#src/middleware/error.js';
import type { CreateTaskInput, ListQuery, UpdateTaskInput } from '#src/schemas/task.js';
import { z } from 'zod';

const uuidSchema = z.string().uuid();

export function assertValidTimes(
  startAt: Date | null | undefined,
  endAt: Date | null | undefined,
): void {
  const start = startAt ?? null;
  const end = endAt ?? null;
  if (start === null && end === null) return;
  if (start !== null && end !== null && end.getTime() > start.getTime()) return;
  throw new HttpError(400, 'startAt and endAt must both be set, and endAt must be after startAt');
}

function assertTaskId(id: string): void {
  if (!uuidSchema.safeParse(id).success) throw new HttpError(404, 'Task not found');
}

async function findOwned(userId: string, id: string): Promise<Task> {
  assertTaskId(id);
  const task = await prisma.task.findFirst({ where: { id, userId } });
  if (!task) throw new HttpError(404, 'Task not found');
  return task;
}

export async function listTasks(userId: string, query: ListQuery = {}): Promise<Task[]> {
  const { from, to, labels } = query;
  return prisma.task.findMany({
    where: {
      userId,
      ...(to ? { startAt: { lt: to } } : {}),
      ...(from ? { endAt: { gt: from } } : {}),
      ...(labels && labels.length > 0 ? { labels: { hasSome: labels } } : {}),
    },
    orderBy: { startAt: 'asc' },
  });
}

export async function listLabels(userId: string): Promise<string[]> {
  const rows = await prisma.$queryRaw<{ label: string }[]>`
    SELECT DISTINCT unnest("labels") AS label
    FROM "Task"
    WHERE "userId" = ${userId}::uuid
    ORDER BY label ASC`;
  return rows.map((r) => r.label);
}

export async function listUnscheduled(userId: string): Promise<Task[]> {
  return prisma.task.findMany({
    where: { userId, startAt: null },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createTask(userId: string, input: CreateTaskInput): Promise<Task> {
  assertValidTimes(input.startAt, input.endAt);
  return prisma.task.create({ data: { ...input, userId } });
}

export async function updateTask(
  userId: string,
  id: string,
  input: UpdateTaskInput,
): Promise<Task> {
  const existing = await findOwned(userId, id);
  const startAt = input.startAt === undefined ? existing.startAt : input.startAt;
  const endAt = input.endAt === undefined ? existing.endAt : input.endAt;
  assertValidTimes(startAt, endAt);
  return prisma.task.update({ where: { id }, data: input });
}

export async function deleteTask(userId: string, id: string): Promise<void> {
  await findOwned(userId, id);
  await prisma.task.delete({ where: { id } });
}

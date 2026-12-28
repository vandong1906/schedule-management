import type { Prisma, Task } from '#src/generated/prisma/client.js';
import { prisma } from '#src/db.js';
import { HttpError } from '#src/middleware/error.js';
import type { CreateTaskInput, ListQuery, UpdateTaskInput } from '#src/schemas/task.js';
import { z } from 'zod';

const SEARCH_LIMIT = 8;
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

export async function listTasks(userId: string, query: ListQuery = {}): Promise<Task[]> {
  const { from, to, labels, open } = query;
  const inRange: Prisma.TaskWhereInput = {
    ...(to ? { startAt: { lt: to } } : {}),
    ...(from ? { endAt: { gt: from } } : {}),
  };
  const unfinished: Prisma.TaskWhereInput = {
    status: { not: 'DONE' },
    OR: [{ startAt: null }, { endAt: { lte: from } }],
  };
  const justFinished: Prisma.TaskWhereInput = { status: 'DONE', updatedAt: { gte: from } };
  return prisma.task.findMany({
    where: {
      userId,
      ...(open && from ? { OR: [inRange, unfinished, justFinished] } : inRange),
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

export async function searchTasks(userId: string, text: string): Promise<Task[]> {
  // Prisma passes LIKE wildcards through, so escape them.
  const contains = text.replace(/[\\%_]/g, '\\$&');
  return prisma.task.findMany({
    where: { userId, title: { contains, mode: 'insensitive' } },
    orderBy: { createdAt: 'desc' },
    take: SEARCH_LIMIT,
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
  assertTaskId(id);
  // Lock the row so two updates at once can't save an end before the start.
  return prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Task"
      WHERE "id" = ${id}::uuid AND "userId" = ${userId}::uuid
      FOR UPDATE`;
    if (locked.length === 0) throw new HttpError(404, 'Task not found');
    const existing = await tx.task.findFirst({ where: { id, userId } });
    if (!existing) throw new HttpError(404, 'Task not found');
    const startAt = input.startAt === undefined ? existing.startAt : input.startAt;
    const endAt = input.endAt === undefined ? existing.endAt : input.endAt;
    assertValidTimes(startAt, endAt);
    const { count } = await tx.task.updateMany({ where: { id, userId }, data: input });
    if (count === 0) throw new HttpError(404, 'Task not found');
    const updated = await tx.task.findFirst({ where: { id, userId } });
    if (!updated) throw new HttpError(404, 'Task not found');
    return updated;
  });
}

export async function deleteTask(userId: string, id: string): Promise<void> {
  assertTaskId(id);
  const { count } = await prisma.task.deleteMany({ where: { id, userId } });
  if (count === 0) throw new HttpError(404, 'Task not found');
}

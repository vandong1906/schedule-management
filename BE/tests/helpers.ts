import { prisma } from '#src/db.js';

export async function resetDb(): Promise<void> {
  await prisma.task.deleteMany();
  await prisma.user.deleteMany();
}

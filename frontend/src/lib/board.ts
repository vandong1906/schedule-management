import type { Status, Task, TaskQuery } from '@/types';

export const STATUSES: Status[] = ['TODO', 'DOING', 'DONE'];

export const STATUS_LABEL: Record<Status, string> = {
  TODO: 'Todo',
  DOING: 'Doing',
  DONE: 'Done',
};

export type BoardRange = 'today' | 'week' | 'all';

export const BOARD_RANGES: { value: BoardRange; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This week' },
  { value: 'all', label: 'All' },
];

export function boardQuery(range: BoardRange, now = new Date()): TaskQuery {
  if (range === 'all') return {};
  const day = (offset: number) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset).toISOString();
  const [first, days] = range === 'today' ? [0, 1] : [-now.getDay(), 7];
  return { from: day(first), to: day(first + days), open: true };
}

export function isOverdue(task: Task, now = new Date()): boolean {
  if (task.status === 'DONE' || !task.endAt) return false;
  return new Date(task.endAt) <= new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

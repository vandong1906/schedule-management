import type { Status } from '@/types';

export const STATUSES: Status[] = ['TODO', 'DOING', 'DONE'];

export const STATUS_LABEL: Record<Status, string> = {
  TODO: 'Todo',
  DOING: 'Doing',
  DONE: 'Done',
};

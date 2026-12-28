import type { Priority } from '@/types';

export const PRIORITY_COLOR: Record<Priority, string> = {
  HIGH: '#dc2626',
  MEDIUM: '#b45309',
  LOW: '#15803d',
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  HIGH: 'High',
  MEDIUM: 'Medium',
  LOW: 'Low',
};

export const PRIORITIES: Priority[] = ['HIGH', 'MEDIUM', 'LOW'];

import { boardQuery, isOverdue } from '@/lib/board';
import type { Task } from '@/types';

const now = new Date(2027, 0, 6, 15, 30);

describe('boardQuery', () => {
  it('covers one day for today', () => {
    expect(boardQuery('today', now)).toEqual({
      from: new Date(2027, 0, 6).toISOString(),
      to: new Date(2027, 0, 7).toISOString(),
      open: true,
    });
  });
  it('covers Sunday to Saturday for this week', () => {
    expect(boardQuery('week', now)).toEqual({
      from: new Date(2027, 0, 3).toISOString(),
      to: new Date(2027, 0, 10).toISOString(),
      open: true,
    });
  });
  it('has no dates for all', () => {
    expect(boardQuery('all', now)).toEqual({});
  });
});

describe('isOverdue', () => {
  const task = (endAt: Date | null, status = 'TODO') =>
    ({ status, endAt: endAt?.toISOString() ?? null }) as Task;

  it('marks unfinished tasks from an earlier day only', () => {
    expect(isOverdue(task(new Date(2027, 0, 5, 10)), now)).toBe(true);
    expect(isOverdue(task(new Date(2027, 0, 5, 10), 'DONE'), now)).toBe(false);
    expect(isOverdue(task(new Date(2027, 0, 6, 10)), now)).toBe(false);
    expect(isOverdue(task(null), now)).toBe(false);
  });
});

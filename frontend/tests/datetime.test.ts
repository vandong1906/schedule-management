import { endWithinDay, moveToDay } from '@/lib/datetime';

describe('moveToDay', () => {
  const day = new Date(2027, 0, 8, 15, 30);

  it.each([
    [
      'a timed task',
      [new Date(2027, 0, 4, 8), new Date(2027, 0, 4, 22)],
      [new Date(2027, 0, 8, 8), new Date(2027, 0, 8, 22)],
    ],
    [
      'a task ending at midnight',
      [new Date(2027, 0, 4, 22), new Date(2027, 0, 5)],
      [new Date(2027, 0, 8, 22), new Date(2027, 0, 9)],
    ],
    [
      'an all-day task',
      [new Date(2027, 0, 4), new Date(2027, 0, 5)],
      [new Date(2027, 0, 8), new Date(2027, 0, 9)],
    ],
  ])('keeps the times of %s', (_name, [start, end], [newStart, newEnd]) => {
    expect(moveToDay(start!, end!, day)).toEqual({ start: newStart, end: newEnd });
  });
});

describe('endWithinDay (one task, one day)', () => {
  const at = (day: number, hour = 0, minute = 0) => new Date(2027, 0, day, hour, minute);

  it.each([
    ['keeps an end on the same day', at(4, 9), at(4, 10), at(4, 10)],
    ['keeps a full day', at(4), at(5), at(5)],
    ['stops at midnight when it runs past it', at(4, 22), at(5, 1), at(5)],
    ['keeps the end time of a task over several days', at(4, 9), at(6, 17), at(4, 17)],
    ['falls back to 1 hour when that end time is too early', at(4, 9), at(6, 8), at(4, 10)],
    ['cuts several full days to one', at(4), at(7), at(5)],
  ])('%s', (_name, start, end, expected) => {
    expect(endWithinDay(start, end)).toEqual(expected);
  });
});

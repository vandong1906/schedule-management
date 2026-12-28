import { screen } from '@testing-library/react';
import { toast } from 'sonner';
import {
  CalendarView,
  handleEventChange,
  initialViewFor,
  toEvents,
  toPatchFromEventChange,
} from '@/components/CalendarView';
import { setViewport } from '@/test/setup';
import { jsonResponse, renderWithProviders } from '@/test/utils';
import type { Task } from '@/types';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

describe('toPatchFromEventChange', () => {
  it('returns the event start and end as ISO strings', () => {
    expect(
      toPatchFromEventChange({
        start: new Date('2027-01-04T09:00:00.000Z'),
        end: new Date('2027-01-04T10:30:00.000Z'),
        allDay: false,
      }),
    ).toEqual({ startAt: '2027-01-04T09:00:00.000Z', endAt: '2027-01-04T10:30:00.000Z' });
  });

  it('defaults a missing end to start + 1 hour for timed events', () => {
    expect(
      toPatchFromEventChange({
        start: new Date('2027-01-04T09:00:00.000Z'),
        end: null,
        allDay: false,
      }),
    ).toEqual({ startAt: '2027-01-04T09:00:00.000Z', endAt: '2027-01-04T10:00:00.000Z' });
  });

  it('defaults a missing end to start + 1 day for all-day events', () => {
    const start = new Date(2027, 0, 4);
    expect(toPatchFromEventChange({ start, end: null, allDay: true })).toEqual({
      startAt: start.toISOString(),
      endAt: new Date(2027, 0, 5).toISOString(),
    });
  });
});

describe('dropping on a whole day', () => {
  const start = new Date(2027, 0, 8);
  const nextDay = new Date(2027, 0, 9);

  it('saves a full day even when the dragged item carries a 1 hour duration', () => {
    const end = new Date(2027, 0, 8, 1);
    expect(toPatchFromEventChange({ start, end, allDay: true })).toEqual({
      startAt: start.toISOString(),
      endAt: nextDay.toISOString(),
    });
  });

  it('shows midnight-to-midnight tasks as all-day, and others as timed', () => {
    const base = {
      id: 'x',
      title: 'x',
      color: '#000000',
      priority: 'LOW',
      status: 'TODO',
      labels: [],
    };
    const make = (from: Date, to: Date) =>
      ({ ...base, startAt: from.toISOString(), endAt: to.toISOString() }) as unknown as Task;
    const events = toEvents([
      make(start, nextDay),
      make(start, new Date(2027, 0, 8, 1)),
      make(new Date(2027, 0, 8, 9), new Date(2027, 0, 9, 9)),
    ]);
    expect(events.map((e) => e.allDay)).toEqual([true, false, false]);
  });
});

describe('priority colors', () => {
  it('colors a task by its priority, not by its stored color', () => {
    const times = { startAt: '2027-01-04T09:00:00.000Z', endAt: '2027-01-04T10:00:00.000Z' };
    const task = { id: 'x', title: 'x', color: '#3b82f6', status: 'TODO', labels: [], ...times };
    const events = toEvents(
      ['HIGH', 'MEDIUM', 'LOW'].map((priority) => ({ ...task, priority }) as unknown as Task),
    );
    expect(events.map((e) => e.backgroundColor)).toEqual(['#dc2626', '#b45309', '#15803d']);
  });
});

describe('one task, one day', () => {
  const start = new Date(2027, 0, 4, 9);
  const end = new Date(2027, 0, 6, 17);
  const sameDayEnd = new Date(2027, 0, 4, 17);

  it('saves a dragged task within the day it was dropped on', () => {
    expect(toPatchFromEventChange({ start, end, allDay: false })).toEqual({
      startAt: start.toISOString(),
      endAt: sameDayEnd.toISOString(),
    });
  });

  it('shows an old task over several days on its start day only', () => {
    const task = {
      id: 'x',
      title: 'x',
      color: '#000000',
      priority: 'LOW',
      status: 'TODO',
      labels: [],
    };
    const [event] = toEvents([
      { ...task, startAt: start.toISOString(), endAt: end.toISOString() } as unknown as Task,
    ]);
    expect(event).toMatchObject({ end: sameDayEnd.toISOString(), allDay: false });
  });
});

describe('initialViewFor', () => {
  it('picks the view by breakpoint', () => {
    expect(initialViewFor('mobile')).toBe('timeGridDay');
    expect(initialViewFor('tablet')).toBe('timeGridWeek');
    expect(initialViewFor('desktop')).toBe('timeGridWeek');
  });
});

describe('handleEventChange', () => {
  const event = {
    id: 't1',
    start: new Date('2027-01-05T10:00:00.000Z'),
    end: new Date('2027-01-05T11:30:00.000Z'),
    allDay: false,
  };

  it('patches the task with the new times', async () => {
    const update = vi.fn().mockResolvedValue(undefined);
    const revert = vi.fn();
    await handleEventChange({ event, revert }, update);
    expect(update).toHaveBeenCalledWith({
      id: 't1',
      patch: { startAt: '2027-01-05T10:00:00.000Z', endAt: '2027-01-05T11:30:00.000Z' },
    });
    expect(revert).not.toHaveBeenCalled();
  });

  it('reverts and shows a toast when the update fails', async () => {
    const update = vi.fn().mockRejectedValue(new Error('boom'));
    const revert = vi.fn();
    await handleEventChange({ event, revert }, update);
    expect(revert).toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith('Something went wrong');
  });
});

describe('CalendarView', () => {
  it('renders a scheduled task title', async () => {
    setViewport(1280);
    const start = new Date();
    start.setHours(9, 0, 0, 0);
    const end = new Date(start.getTime() + 3_600_000);
    const task: Task = {
      id: 'a',
      title: 'Team standup',
      description: null,
      color: '#3b82f6',
      priority: 'MEDIUM',
      status: 'TODO',
      labels: ['work', 'a', 'b'],
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    vi.mocked(fetch).mockImplementation((input) =>
      Promise.resolve(
        String(input).startsWith('/api/tasks')
          ? jsonResponse(200, { tasks: [task] })
          : jsonResponse(200, { labels: [] }),
      ),
    );
    renderWithProviders(<CalendarView labels={[]} onLabelsChange={() => {}} />);
    expect(await screen.findByText('Team standup')).toBeInTheDocument();
    expect(screen.getByText('+1')).toBeInTheDocument();
  });
});

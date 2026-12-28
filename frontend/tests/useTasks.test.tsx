import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useUpdateTask } from '@/hooks/useTasks';
import { jsonResponse } from '@/test/utils';
import type { Task } from '@/types';

const RANGE = { from: '2026-03-02T00:00:00.000Z', to: '2026-03-09T00:00:00.000Z' };
const RANGE_KEY = ['tasks', RANGE];
const UNSCHEDULED_KEY = ['tasks', 'unscheduled'];

function makeTask(over: Partial<Task> = {}): Task {
  return {
    id: 't1',
    title: 'Read',
    description: null,
    color: '#3b82f6',
    priority: 'MEDIUM',
    status: 'TODO',
    labels: [],
    startAt: null,
    endAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...over,
  };
}

const SCHEDULE = { startAt: '2026-03-03T09:00:00.000Z', endAt: '2026-03-03T10:00:00.000Z' };

function setup(range: Task[], unscheduled: Task[]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(RANGE_KEY, range);
  client.setQueryData(UNSCHEDULED_KEY, unscheduled);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = renderHook(() => useUpdateTask(), { wrapper });
  return { client, ...hook };
}

describe('useUpdateTask optimistic update', () => {
  it('moves a scheduled task from unscheduled into an overlapping range list', async () => {
    vi.mocked(fetch).mockReturnValue(new Promise(() => {}));
    const { client, result } = setup([], [makeTask()]);
    act(() => result.current.mutate({ id: 't1', patch: SCHEDULE }));

    await waitFor(() => expect(client.getQueryData<Task[]>(UNSCHEDULED_KEY)).toEqual([]));
    expect(client.getQueryData<Task[]>(RANGE_KEY)?.map((t) => t.id)).toEqual(['t1']);
  });

  it('keeps an unscheduled card on the board when it is moved to Done', async () => {
    vi.mocked(fetch).mockReturnValue(new Promise(() => {}));
    const { client, result } = setup([], []);
    const key = ['tasks', { ...RANGE, open: true }];
    client.setQueryData(key, [makeTask()]);
    act(() => result.current.mutate({ id: 't1', patch: { status: 'DONE' } }));
    await waitFor(() => expect(client.getQueryData<Task[]>(key)?.[0]?.status).toBe('DONE'));
  });

  it('does not add to a range list it does not overlap', async () => {
    vi.mocked(fetch).mockReturnValue(new Promise(() => {}));
    const { client, result } = setup([], [makeTask()]);
    act(() =>
      result.current.mutate({
        id: 't1',
        patch: { startAt: '2026-04-03T09:00:00.000Z', endAt: '2026-04-03T10:00:00.000Z' },
      }),
    );
    await waitFor(() => expect(client.getQueryData<Task[]>(UNSCHEDULED_KEY)).toEqual([]));
    expect(client.getQueryData<Task[]>(RANGE_KEY)).toEqual([]);
  });

  it('moves an unscheduled patch from the range list into unscheduled', async () => {
    vi.mocked(fetch).mockReturnValue(new Promise(() => {}));
    const { client, result } = setup([makeTask(SCHEDULE)], []);
    act(() => result.current.mutate({ id: 't1', patch: { startAt: null, endAt: null } }));

    await waitFor(() => expect(client.getQueryData<Task[]>(RANGE_KEY)).toEqual([]));
    expect(client.getQueryData<Task[]>(UNSCHEDULED_KEY)?.map((t) => t.id)).toEqual(['t1']);
  });

  it('rolls both lists back on error', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse(500, { error: 'boom' }));
    const original = makeTask();
    const { client, result } = setup([], [original]);
    act(() => result.current.mutate({ id: 't1', patch: SCHEDULE }));

    await waitFor(() => expect(result.current.isError).toBe(true));
    await waitFor(() => {
      expect(client.getQueryData<Task[]>(UNSCHEDULED_KEY)).toEqual([original]);
      expect(client.getQueryData<Task[]>(RANGE_KEY)).toEqual([]);
    });
  });
});

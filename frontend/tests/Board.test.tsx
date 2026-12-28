import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Board, statusAfterDrop } from '@/components/Board';
import { BoardPage } from '@/pages/BoardPage';
import { setViewport } from '@/test/setup';
import { jsonResponse, renderWithProviders } from '@/test/utils';
import type { Status, Task } from '@/types';

function makeTask(id: string, title: string, status: Status, extra: Partial<Task> = {}): Task {
  return {
    id,
    title,
    description: null,
    color: '#3b82f6',
    priority: 'MEDIUM',
    status,
    labels: [],
    startAt: null,
    endAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...extra,
  };
}

const tasks = [
  makeTask('a', 'Read book', 'TODO', { priority: 'HIGH', labels: ['study'] }),
  makeTask('b', 'Pay bills', 'TODO'),
  makeTask('c', 'Write code', 'DOING', {
    startAt: '2026-01-05T09:00:00.000Z',
    endAt: '2026-01-05T10:00:00.000Z',
  }),
  makeTask('d', 'Ship it', 'DONE'),
];

beforeEach(() => {
  vi.mocked(fetch).mockImplementation((input, init) => {
    const url = String(input);
    if (init?.method === 'PATCH') {
      return Promise.resolve(jsonResponse(200, { task: { ...tasks[0], status: 'DONE' } }));
    }
    return Promise.resolve(
      url.startsWith('/api/tasks')
        ? jsonResponse(200, { tasks })
        : jsonResponse(200, { labels: ['study'] }),
    );
  });
});

describe('statusAfterDrop', () => {
  const todo = tasks[0]!;
  it('returns the new status when dropped on another column', () => {
    expect(statusAfterDrop(todo, 'DONE')).toBe('DONE');
  });
  it('returns null on the same column', () => {
    expect(statusAfterDrop(todo, 'TODO')).toBeNull();
  });
  it('returns null when dropped outside', () => {
    expect(statusAfterDrop(todo, null)).toBeNull();
  });
  it('returns null when dropped on something that is not a column', () => {
    expect(statusAfterDrop(todo, 'some-task-id')).toBeNull();
  });
});

describe('Board range', () => {
  const lastTasksUrl = () =>
    new URL(
      vi
        .mocked(fetch)
        .mock.calls.map(([input]) => String(input))
        .filter((url) => url.startsWith('/api/tasks'))
        .at(-1)!,
      'http://localhost',
    );

  it('opens on this week and loads everything only for All', async () => {
    setViewport(1280);
    renderWithProviders(<BoardPage />);
    await screen.findByText('Read book');
    expect(screen.getByRole('button', { name: 'This week' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(lastTasksUrl().searchParams.get('open')).toBe('true');
    expect(lastTasksUrl().searchParams.has('from')).toBe(true);

    await userEvent.click(screen.getByRole('button', { name: 'All' }));
    await waitFor(() => expect(lastTasksUrl().search).toBe(''));
  });

  it('marks unfinished tasks from earlier days as overdue', async () => {
    setViewport(1280);
    renderWithProviders(<BoardPage />);
    const doing = await screen.findByRole('region', { name: 'Doing' });
    expect(await within(doing).findByText('Overdue')).toBeInTheDocument();
  });

  it('shows 20 cards per column, then more on request', async () => {
    setViewport(1280);
    const many = Array.from({ length: 45 }, (_, i) => makeTask(`m${i}`, `Card ${i}`, 'TODO'));
    vi.mocked(fetch).mockImplementation((input) =>
      Promise.resolve(
        String(input).startsWith('/api/tasks')
          ? jsonResponse(200, { tasks: many })
          : jsonResponse(200, { labels: [] }),
      ),
    );
    renderWithProviders(<BoardPage />);
    expect(await screen.findAllByText(/^Card /)).toHaveLength(20);
    await userEvent.click(screen.getByRole('button', { name: 'Show more (25)' }));
    expect(screen.getAllByText(/^Card /)).toHaveLength(40);
    await userEvent.click(screen.getByRole('button', { name: 'Show more (5)' }));
    expect(screen.getAllByText(/^Card /)).toHaveLength(45);
    expect(screen.queryByRole('button', { name: /Show more/ })).not.toBeInTheDocument();
  });
});

describe('Board', () => {
  it('groups tasks by status with counts on a desktop', async () => {
    setViewport(1280);
    renderWithProviders(<Board />);
    await screen.findByText('Read book');
    const todo = screen.getByRole('region', { name: 'Todo' });
    expect(within(todo).getByText('Read book')).toBeInTheDocument();
    expect(within(todo).getByText('Pay bills')).toBeInTheDocument();
    expect(within(todo).getByText('High')).toBeInTheDocument();
    expect(within(todo).getByText('study')).toBeInTheDocument();
    expect(within(todo).getAllByText('Unscheduled')).toHaveLength(2);
    expect(within(todo).getByText('2')).toBeInTheDocument();
    const doing = screen.getByRole('region', { name: 'Doing' });
    expect(within(doing).getByText('Write code')).toBeInTheDocument();
    expect(within(doing).queryByText('Unscheduled')).not.toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Done' })).getByText('Ship it')).toBeVisible();
  });

  it('opens the task form when a card is clicked', async () => {
    setViewport(1280);
    renderWithProviders(<Board />);
    await userEvent.click(await screen.findByText('Write code'));
    expect(await screen.findByLabelText('Title')).toHaveValue('Write code');
  });

  it('shows tabs with counts and only the Todo column on a phone', async () => {
    setViewport(375);
    renderWithProviders(<Board />);
    expect(await screen.findByRole('tab', { name: 'Todo (2)' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Doing (1)' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Done (1)' })).toBeInTheDocument();
    expect(screen.getByText('Read book')).toBeVisible();
    expect(screen.queryByText('Write code')).not.toBeInTheDocument();
  });

  it('moves a card to Done from the Move to menu on a phone', async () => {
    setViewport(375);
    renderWithProviders(<Board />);
    await screen.findByText('Read book');
    await userEvent.click(screen.getByRole('button', { name: 'Move Read book to…' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Done' }));
    const patch = vi
      .mocked(fetch)
      .mock.calls.find(([, init]) => (init as RequestInit | undefined)?.method === 'PATCH');
    expect(String(patch?.[0])).toBe('/api/tasks/a');
    expect(JSON.parse(String((patch?.[1] as RequestInit).body))).toEqual({ status: 'DONE' });
  });
});

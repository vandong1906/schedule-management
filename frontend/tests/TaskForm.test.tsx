import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TaskForm } from '@/components/TaskForm';
import { isoToLocalInput } from '@/lib/datetime';
import { setViewport } from '@/test/setup';
import { jsonResponse, renderWithProviders } from '@/test/utils';
import type { Task } from '@/types';

const task: Task = {
  id: 't1',
  title: 'Existing',
  description: null,
  color: '#3b82f6',
  priority: 'MEDIUM',
  status: 'TODO',
  labels: [],
  startAt: null,
  endAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

function mockApi() {
  vi.mocked(fetch).mockImplementation((input, init) => {
    const url = String(input);
    const method = init?.method ?? 'GET';
    if (url === '/api/labels') return Promise.resolve(jsonResponse(200, { labels: [] }));
    if (method === 'POST') return Promise.resolve(jsonResponse(201, { task }));
    if (method === 'DELETE') return Promise.resolve(jsonResponse(204));
    return Promise.resolve(jsonResponse(200, { task }));
  });
}

function mutationCalls(method: string) {
  return vi.mocked(fetch).mock.calls.filter(([, init]) => init?.method === method);
}

describe('TaskForm', () => {
  beforeEach(mockApi);

  it('creates a task and closes', async () => {
    const onClose = vi.fn();
    renderWithProviders(<TaskForm onClose={onClose} />);
    await userEvent.type(await screen.findByLabelText('Title'), 'Read book');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    const [url, init] = mutationCalls('POST')[0]!;
    expect(url).toBe('/api/tasks');
    expect(JSON.parse(String(init?.body))).toMatchObject({
      title: 'Read book',
      startAt: null,
      endAt: null,
    });
  });

  it('blocks submit when the title is empty', async () => {
    renderWithProviders(<TaskForm onClose={vi.fn()} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Title is required')).toBeInTheDocument();
    expect(mutationCalls('POST')).toHaveLength(0);
  });

  it('has no separate color field and leaves the stored color alone', async () => {
    renderWithProviders(<TaskForm onClose={vi.fn()} />);
    await userEvent.type(await screen.findByLabelText('Title'), 'X');
    expect(screen.queryByLabelText('Color')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(mutationCalls('POST')).toHaveLength(1));
    expect(JSON.parse(String(mutationCalls('POST')[0]![1]?.body))).not.toHaveProperty('color');
  });

  it('blocks submit when end is not after start', async () => {
    renderWithProviders(<TaskForm onClose={vi.fn()} />);
    await userEvent.type(await screen.findByLabelText('Title'), 'X');
    await userEvent.type(screen.getByLabelText('Start'), '2026-03-02T10:00');
    await userEvent.type(screen.getByLabelText('End'), '2026-03-02T09:00');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('End must be after start')).toBeInTheDocument();
    expect(mutationCalls('POST')).toHaveLength(0);
  });

  it('blocks submit when the task ends on another day', async () => {
    renderWithProviders(<TaskForm onClose={vi.fn()} />);
    await userEvent.type(await screen.findByLabelText('Title'), 'X');
    await userEvent.type(screen.getByLabelText('Start'), '2026-03-02T10:00');
    await userEvent.type(screen.getByLabelText('End'), '2026-03-04T11:00');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Start and end must be on the same day')).toBeInTheDocument();
    expect(mutationCalls('POST')).toHaveLength(0);
  });

  it('sends start/end as ISO UTC strings', async () => {
    renderWithProviders(<TaskForm onClose={vi.fn()} />);
    await userEvent.type(await screen.findByLabelText('Title'), 'X');
    await userEvent.type(screen.getByLabelText('Start'), '2026-03-02T09:00');
    await userEvent.type(screen.getByLabelText('End'), '2026-03-02T10:00');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(mutationCalls('POST')).toHaveLength(1));
    const body = JSON.parse(String(mutationCalls('POST')[0]![1]?.body));
    expect(body.startAt).toBe(new Date('2026-03-02T09:00').toISOString());
    expect(body.endAt).toBe(new Date('2026-03-02T10:00').toISOString());
  });

  it('sends the typed labels', async () => {
    renderWithProviders(<TaskForm onClose={vi.fn()} />);
    await userEvent.type(await screen.findByLabelText('Title'), 'Read book');
    await userEvent.type(screen.getByLabelText('Labels'), 'study{Enter}');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(mutationCalls('POST')).toHaveLength(1));
    expect(JSON.parse(String(mutationCalls('POST')[0]![1]?.body)).labels).toEqual(['study']);
  });

  it('shows the API error message', async () => {
    vi.mocked(fetch).mockImplementation((input, init) =>
      Promise.resolve(
        String(input) === '/api/labels'
          ? jsonResponse(200, { labels: [] })
          : init?.method === 'POST'
            ? jsonResponse(400, { error: 'startAt and endAt must both be set' })
            : jsonResponse(200, { task }),
      ),
    );
    const onClose = vi.fn();
    renderWithProviders(<TaskForm onClose={onClose} />);
    await userEvent.type(await screen.findByLabelText('Title'), 'X');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'startAt and endAt must both be set',
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  it('edit mode is prefilled and deletes after confirm', async () => {
    const onClose = vi.fn();
    renderWithProviders(<TaskForm task={task} onClose={onClose} />);
    expect(await screen.findByLabelText('Title')).toHaveValue('Existing');
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Delete this task?')).toBeInTheDocument();
    expect(mutationCalls('DELETE')).toHaveLength(0);
    await userEvent.click(screen.getByText('Yes, delete it'));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(mutationCalls('DELETE')[0]![0]).toBe('/api/tasks/t1');
  });

  it('keeps the task and the form open when the delete popup is cancelled', async () => {
    const onClose = vi.fn();
    renderWithProviders(<TaskForm task={task} onClose={onClose} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    await userEvent.click(await screen.findByText('Keep it'));
    await waitFor(() => expect(screen.queryByText('Delete this task?')).not.toBeInTheDocument());
    expect(mutationCalls('DELETE')).toHaveLength(0);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('edit mode converts stored ISO back to local datetime-local values', async () => {
    const iso = new Date('2026-03-02T09:30').toISOString();
    renderWithProviders(
      <TaskForm task={{ ...task, startAt: iso, endAt: iso }} onClose={vi.fn()} />,
    );
    expect(await screen.findByLabelText('Start')).toHaveValue('2026-03-02T09:30');
  });

  it('renders as a full-height sheet on a phone and a dialog on desktop', async () => {
    setViewport(375);
    const { unmount } = renderWithProviders(<TaskForm onClose={vi.fn()} />);
    const sheet = await screen.findByRole('dialog');
    expect(sheet).toHaveAttribute('data-slot', 'sheet-content');
    expect(sheet.className).toContain('h-full');
    unmount();

    setViewport(1280);
    renderWithProviders(<TaskForm onClose={vi.fn()} />);
    expect(await screen.findByRole('dialog')).toHaveAttribute('data-slot', 'dialog-content');
  });

  describe('copy from an old task', () => {
    const old: Task = {
      ...task,
      id: 'old',
      title: 'Gym legs',
      description: 'Squats',
      priority: 'HIGH',
      status: 'DONE',
      labels: ['health'],
      startAt: new Date('2026-03-02T09:00').toISOString(),
      endAt: new Date('2026-03-02T10:30').toISOString(),
    };

    function mockSearch(found: Task[]) {
      vi.mocked(fetch).mockImplementation((input, init) => {
        const url = String(input);
        if (url === '/api/labels') return Promise.resolve(jsonResponse(200, { labels: [] }));
        if (url.startsWith('/api/tasks/search'))
          return Promise.resolve(jsonResponse(200, { tasks: found }));
        return Promise.resolve(jsonResponse(init?.method === 'POST' ? 201 : 200, { task }));
      });
    }

    it('fills the form, moves the time to today and saves a new To do task', async () => {
      mockSearch([old]);
      renderWithProviders(<TaskForm onClose={vi.fn()} />);
      await userEvent.type(await screen.findByLabelText('Copy from an old task'), 'gym');
      await userEvent.click(await screen.findByRole('button', { name: /Gym legs/ }));

      const today = isoToLocalInput(new Date().toISOString()).slice(0, 10);
      expect(screen.getByLabelText('Title')).toHaveValue('Gym legs');
      expect(screen.getByLabelText('Start')).toHaveValue(`${today}T09:00`);
      expect(screen.getByLabelText('End')).toHaveValue(`${today}T10:30`);
      expect(screen.queryByRole('button', { name: /Gym legs/ })).not.toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Save' }));
      await waitFor(() => expect(mutationCalls('POST')).toHaveLength(1));
      expect(JSON.parse(String(mutationCalls('POST')[0]![1]?.body))).toEqual({
        title: 'Gym legs',
        description: 'Squats',
        priority: 'HIGH',
        status: 'TODO',
        labels: ['health'],
        startAt: new Date(`${today}T09:00`).toISOString(),
        endAt: new Date(`${today}T10:30`).toISOString(),
      });
      expect(mutationCalls('PATCH')).toHaveLength(0);
    });

    it('leaves the times empty when the old task has none', async () => {
      mockSearch([{ ...old, startAt: null, endAt: null }]);
      renderWithProviders(<TaskForm onClose={vi.fn()} />);
      await userEvent.type(await screen.findByLabelText('Copy from an old task'), 'gym');
      await userEvent.click(await screen.findByRole('button', { name: /Gym legs/ }));
      expect(screen.getByLabelText('Start')).toHaveValue('');
      expect(screen.getByLabelText('End')).toHaveValue('');
    });

    it('says when nothing is found, and Enter does not save', async () => {
      mockSearch([]);
      renderWithProviders(<TaskForm onClose={vi.fn()} />);
      await userEvent.type(await screen.findByLabelText('Title'), 'X');
      await userEvent.type(screen.getByLabelText('Copy from an old task'), 'zzz{Enter}');
      expect(await screen.findByText('No old tasks found')).toBeInTheDocument();
      expect(mutationCalls('POST')).toHaveLength(0);
    });

    it('starts with the cursor in Title', async () => {
      renderWithProviders(<TaskForm onClose={vi.fn()} />);
      expect(await screen.findByLabelText('Title')).toHaveFocus();
    });

    it('is not shown when editing', async () => {
      renderWithProviders(<TaskForm task={task} onClose={vi.fn()} />);
      await screen.findByLabelText('Title');
      expect(screen.queryByLabelText('Copy from an old task')).not.toBeInTheDocument();
    });
  });
});

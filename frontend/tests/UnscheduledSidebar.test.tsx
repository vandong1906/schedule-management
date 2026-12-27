import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UnscheduledSidebar } from '@/components/UnscheduledSidebar';
import { setViewport } from '@/test/setup';
import { jsonResponse, renderWithProviders } from '@/test/utils';
import type { Task } from '@/types';

function makeTask(id: string, title: string): Task {
  return {
    id,
    title,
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
}

const tasks = [makeTask('a', 'Read book'), makeTask('b', 'Pay bills')];

beforeEach(() => {
  vi.mocked(fetch).mockImplementation((input) =>
    Promise.resolve(
      String(input) === '/api/tasks/unscheduled'
        ? jsonResponse(200, { tasks })
        : jsonResponse(200, { labels: [] }),
    ),
  );
});

describe('UnscheduledSidebar', () => {
  it('renders draggable items on desktop', async () => {
    setViewport(1280);
    renderWithProviders(<UnscheduledSidebar />);
    const item = (await screen.findByText('Read book')).closest('.unscheduled-item');
    expect(item).toHaveAttribute('data-task-id', 'a');
    expect(screen.getByText('Pay bills').closest('.unscheduled-item')).toHaveAttribute(
      'data-task-id',
      'b',
    );
  });

  it('hides the list on a phone until the button is pressed', async () => {
    setViewport(375);
    renderWithProviders(<UnscheduledSidebar />);
    const button = await screen.findByRole('button', { name: 'Unscheduled (2)' });
    expect(screen.queryByText('Read book')).not.toBeInTheDocument();
    await userEvent.click(button);
    expect(await screen.findByText('Read book')).toBeInTheDocument();
  });

  it('collapses and expands on a tablet', async () => {
    setViewport(800);
    renderWithProviders(<UnscheduledSidebar />);
    expect(await screen.findByText('Read book')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Toggle unscheduled' }));
    expect(screen.queryByText('Read book')).not.toBeInTheDocument();
  });

  it('opens the task form when an item is clicked', async () => {
    setViewport(1280);
    renderWithProviders(<UnscheduledSidebar />);
    await userEvent.click(await screen.findByText('Read book'));
    expect(await screen.findByLabelText('Title')).toHaveValue('Read book');
  });
});

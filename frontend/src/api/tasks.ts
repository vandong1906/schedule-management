import { apiFetch } from '@/api/client';
import type { Task, TaskInput, TaskQuery } from '@/types';

export async function listTasks(query: TaskQuery = {}): Promise<Task[]> {
  const params = new URLSearchParams();
  if (query.from) params.set('from', query.from);
  if (query.to) params.set('to', query.to);
  if (query.open) params.set('open', 'true');
  if (query.labels?.length) params.set('labels', query.labels.join(','));
  const qs = params.toString();
  const { tasks } = await apiFetch<{ tasks: Task[] }>(`/tasks${qs ? `?${qs}` : ''}`);
  return tasks;
}

export async function listUnscheduled(): Promise<Task[]> {
  const { tasks } = await apiFetch<{ tasks: Task[] }>('/tasks/unscheduled');
  return tasks;
}

export async function searchTasks(text: string): Promise<Task[]> {
  const { tasks } = await apiFetch<{ tasks: Task[] }>(
    `/tasks/search?q=${encodeURIComponent(text)}`,
  );
  return tasks;
}

export async function createTask(input: TaskInput): Promise<Task> {
  const { task } = await apiFetch<{ task: Task }>('/tasks', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return task;
}

export async function updateTask(id: string, patch: Partial<TaskInput>): Promise<Task> {
  const { task } = await apiFetch<{ task: Task }>(`/tasks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
  return task;
}

export async function deleteTask(id: string): Promise<void> {
  await apiFetch<void>(`/tasks/${id}`, { method: 'DELETE' });
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as tasksApi from '@/api/tasks';
import type { TaskQuery } from '@/api/tasks';
import type { Task, TaskInput } from '@/types';

export function useTaskList(range?: TaskQuery) {
  return useQuery({
    queryKey: ['tasks', range ?? 'all'],
    queryFn: () => tasksApi.listTasks(range),
  });
}

export function useUnscheduled() {
  return useQuery({ queryKey: ['tasks', 'unscheduled'], queryFn: tasksApi.listUnscheduled });
}

function useInvalidateAll() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['tasks'] }),
      queryClient.invalidateQueries({ queryKey: ['labels'] }),
    ]);
}

export function useCreateTask() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (input: TaskInput) => tasksApi.createTask(input),
    onSettled: invalidate,
  });
}

export function useDeleteTask() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (id: string) => tasksApi.deleteTask(id),
    onSettled: invalidate,
  });
}

function overlaps(task: Task, range: TaskQuery): boolean {
  if (!task.startAt || !task.endAt) return false;
  const start = new Date(task.startAt).getTime();
  const end = new Date(task.endAt).getTime();
  if (range.to && start >= new Date(range.to).getTime()) return false;
  if (range.from && end <= new Date(range.from).getTime()) return false;
  return true;
}

/** Whether `task` belongs in the cached list stored under `key`. */
function belongsTo(task: Task, key: readonly unknown[]): boolean {
  const scope = key[1];
  if (scope === 'unscheduled') return task.startAt === null;
  if (scope === 'all' || scope === undefined || typeof scope !== 'object' || scope === null) {
    return true;
  }
  const range = scope as TaskQuery;
  if ((range.from || range.to) && !overlaps(task, range)) return false;
  if (range.labels?.length && !range.labels.some((l) => task.labels.includes(l))) return false;
  return true;
}

export function useUpdateTask() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<TaskInput> }) =>
      tasksApi.updateTask(id, patch),
    onMutate: async ({ id, patch }) => {
      await queryClient.cancelQueries({ queryKey: ['tasks'] });
      const snapshots = queryClient.getQueriesData<Task[]>({ queryKey: ['tasks'] });
      const current = snapshots.flatMap(([, list]) => list ?? []).find((t) => t.id === id);
      if (current) {
        const next = { ...current, ...patch } as Task;
        for (const [key, list] of snapshots) {
          if (!list) continue;
          const rest = list.filter((t) => t.id !== id);
          const merged = belongsTo(next, key)
            ? list.some((t) => t.id === id)
              ? list.map((t) => (t.id === id ? next : t))
              : [...rest, next]
            : rest;
          queryClient.setQueryData(key, merged);
        }
      }
      return { snapshots };
    },
    onError: (_error, _vars, context) => {
      context?.snapshots.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },
    onSettled: invalidate,
  });
}

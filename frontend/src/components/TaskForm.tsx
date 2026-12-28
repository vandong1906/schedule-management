import { useState, type ReactNode } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { LabelInput } from '@/components/LabelInput';
import { OldTaskSearch } from '@/components/OldTaskSearch';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { useLabels } from '@/hooks/useLabels';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { useCreateTask, useDeleteTask, useUpdateTask } from '@/hooks/useTasks';
import { confirmDelete, isConfirmOpen } from '@/lib/confirm';
import { errorMessage } from '@/lib/errors';
import { endOfDay, isoToLocalInput, localInputToIso, moveToDay } from '@/lib/datetime';
import { PRIORITIES, PRIORITY_COLOR, PRIORITY_LABEL } from '@/lib/priority';
import type { Task } from '@/types';

const schema = z
  .object({
    title: z.string().trim().min(1, 'Title is required').max(200),
    description: z.string(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH']),
    status: z.enum(['TODO', 'DOING', 'DONE']),
    labels: z.array(z.string()),
    startAt: z.string(),
    endAt: z.string(),
  })
  .superRefine((v, ctx) => {
    if (!v.startAt && !v.endAt) return;
    if (!v.startAt || !v.endAt) {
      ctx.addIssue({
        code: 'custom',
        path: ['endAt'],
        message: 'Set both start and end, or neither',
      });
    } else if (new Date(v.endAt) <= new Date(v.startAt)) {
      ctx.addIssue({ code: 'custom', path: ['endAt'], message: 'End must be after start' });
    } else if (new Date(v.endAt) > endOfDay(new Date(v.startAt))) {
      ctx.addIssue({
        code: 'custom',
        path: ['endAt'],
        message: 'Start and end must be on the same day',
      });
    }
  });

type FormValues = z.infer<typeof schema>;

function copyValues(old: Task): FormValues {
  const moved =
    old.startAt && old.endAt
      ? moveToDay(new Date(old.startAt), new Date(old.endAt), new Date())
      : null;
  return {
    title: old.title,
    description: old.description ?? '',
    priority: old.priority,
    status: 'TODO',
    labels: old.labels,
    startAt: isoToLocalInput(moved?.start.toISOString() ?? null),
    endAt: isoToLocalInput(moved?.end.toISOString() ?? null),
  };
}

interface TaskFormProps {
  task?: Task;
  onClose: () => void;
}

function Field({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error && <p className="text-destructive text-sm">{error}</p>}
    </div>
  );
}

function TaskFormBody({ task, onClose }: TaskFormProps) {
  const [apiError, setApiError] = useState<string | null>(null);
  const { data: suggestions = [] } = useLabels();
  const create = useCreateTask();
  const update = useUpdateTask();
  const remove = useDeleteTask();

  const {
    register,
    control,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: task?.title ?? '',
      description: task?.description ?? '',
      priority: task?.priority ?? 'MEDIUM',
      status: task?.status ?? 'TODO',
      labels: task?.labels ?? [],
      startAt: isoToLocalInput(task?.startAt ?? null),
      endAt: isoToLocalInput(task?.endAt ?? null),
    },
  });

  async function run(action: () => Promise<unknown>, success: string) {
    setApiError(null);
    try {
      await action();
      toast.success(success);
      onClose();
    } catch (error) {
      const message = errorMessage(error);
      setApiError(message);
      toast.error(message);
    }
  }

  const onSubmit = handleSubmit((v) => {
    const input = {
      title: v.title.trim(),
      description: v.description.trim() || null,
      priority: v.priority,
      status: v.status,
      labels: v.labels,
      startAt: localInputToIso(v.startAt),
      endAt: localInputToIso(v.endAt),
    };
    return run(
      () => (task ? update.mutateAsync({ id: task.id, patch: input }) : create.mutateAsync(input)),
      task ? 'Task updated' : 'Task created',
    );
  });

  async function onDelete(button: HTMLElement) {
    const dialog = button.closest<HTMLElement>('[role=dialog]');
    if (task && (await confirmDelete('Delete this task?', dialog))) {
      await run(() => remove.mutateAsync(task.id), 'Task deleted');
    }
  }

  function copyFrom(old: Task) {
    reset(copyValues(old));
    setFocus('title');
  }

  return (
    <form
      onSubmit={(e) => void onSubmit(e)}
      className="flex flex-col gap-4 overflow-y-auto p-4 md:overflow-visible md:p-0"
      noValidate
    >
      {!task && <OldTaskSearch onPick={copyFrom} />}
      <Field label="Title" htmlFor="task-title" error={errors.title?.message}>
        <Input id="task-title" autoFocus {...register('title')} />
      </Field>
      <Field label="Description" htmlFor="task-description">
        <Textarea id="task-description" {...register('description')} />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Priority" htmlFor="task-priority">
          <Controller
            control={control}
            name="priority"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="task-priority" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p}>
                      <span
                        aria-hidden
                        className="size-3 shrink-0 rounded-full"
                        style={{ backgroundColor: PRIORITY_COLOR[p] }}
                      />
                      {PRIORITY_LABEL[p]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>
        <Field label="Status" htmlFor="task-status">
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="task-status" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TODO">To do</SelectItem>
                  <SelectItem value="DOING">Doing</SelectItem>
                  <SelectItem value="DONE">Done</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Start" htmlFor="task-start">
          <Input id="task-start" type="datetime-local" {...register('startAt')} />
        </Field>
        <Field label="End" htmlFor="task-end" error={errors.endAt?.message}>
          <Input id="task-end" type="datetime-local" {...register('endAt')} />
        </Field>
      </div>
      <Controller
        control={control}
        name="labels"
        render={({ field }) => (
          <LabelInput value={field.value} onChange={field.onChange} suggestions={suggestions} />
        )}
      />
      {apiError && (
        <p role="alert" className="text-destructive text-sm">
          {apiError}
        </p>
      )}
      <div className="flex justify-between gap-2">
        {task ? (
          <Button
            type="button"
            variant="destructive"
            onClick={(e) => void onDelete(e.currentTarget)}
          >
            Delete
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            Save
          </Button>
        </div>
      </div>
    </form>
  );
}

export function TaskForm({ task, onClose }: TaskFormProps) {
  const isMobile = useIsMobile();
  const title = task ? 'Edit task' : 'New task';
  const description = 'Fill in the task details.';
  const onOpenChange = (open: boolean) => {
    if (!open) onClose();
  };
  const onEscapeKeyDown = (event: KeyboardEvent) => {
    if (isConfirmOpen()) event.preventDefault();
  };

  if (isMobile) {
    return (
      <Sheet open onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          className="data-[side=bottom]:h-full"
          onEscapeKeyDown={onEscapeKeyDown}
        >
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription className="sr-only">{description}</SheetDescription>
          </SheetHeader>
          <TaskFormBody task={task} onClose={onClose} />
        </SheetContent>
      </Sheet>
    );
  }
  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[90vh] overflow-y-auto p-6 sm:max-w-2xl lg:max-w-4xl"
        onEscapeKeyDown={onEscapeKeyDown}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">{description}</DialogDescription>
        </DialogHeader>
        <TaskFormBody task={task} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
}

import { useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { toast } from 'sonner';
import { BoardColumn } from '@/components/BoardColumn';
import { LabelFilter } from '@/components/LabelFilter';
import { TaskForm } from '@/components/TaskForm';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useBreakpoint } from '@/hooks/useMediaQuery';
import { useTaskList, useUpdateTask } from '@/hooks/useTasks';
import { STATUSES, STATUS_LABEL } from '@/lib/board';
import { errorMessage } from '@/lib/errors';
import type { Status, Task } from '@/types';

/** New status after dropping `activeTask` on `overId`; `null` = nothing to save. */
export function statusAfterDrop(activeTask: Task, overId: string | null): Status | null {
  const target = STATUSES.find((s) => s === overId);
  if (!target || target === activeTask.status) return null;
  return target;
}

interface BoardProps {
  labels?: string[];
  onLabelsChange?: (labels: string[]) => void;
}

export function Board({ labels = [], onLabelsChange }: BoardProps) {
  const breakpoint = useBreakpoint();
  const { data: tasks = [] } = useTaskList(labels.length ? { labels } : undefined);
  const { mutateAsync: updateTask } = useUpdateTask();
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = tasks.find((t) => t.id === editingId);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 300, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );

  const byStatus = (status: Status) => tasks.filter((t) => t.status === status);

  async function move(task: Task, status: Status) {
    try {
      await updateTask({ id: task.id, patch: { status } });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    const task = tasks.find((t) => t.id === active.id);
    if (!task) return;
    const status = statusAfterDrop(task, over ? String(over.id) : null);
    if (status) void move(task, status);
  }

  const open = (task: Task) => setEditingId(task.id);
  const isPhone = breakpoint === 'mobile';

  return (
    <div className="flex flex-col gap-4">
      {onLabelsChange && <LabelFilter selected={labels} onChange={onLabelsChange} />}
      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        {isPhone ? (
          <Tabs defaultValue="TODO">
            <TabsList className="w-full">
              {STATUSES.map((s) => (
                <TabsTrigger key={s} value={s}>
                  {STATUS_LABEL[s]} ({byStatus(s).length})
                </TabsTrigger>
              ))}
            </TabsList>
            {STATUSES.map((s) => (
              <TabsContent key={s} value={s}>
                <BoardColumn
                  status={s}
                  tasks={byStatus(s)}
                  onOpen={open}
                  onMove={move}
                  hideHeading
                />
              </TabsContent>
            ))}
          </Tabs>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-2 lg:grid lg:grid-cols-3 lg:overflow-visible">
            {STATUSES.map((s) => (
              <div key={s} className="min-w-[280px] flex-1 lg:min-w-0">
                <BoardColumn status={s} tasks={byStatus(s)} onOpen={open} />
              </div>
            ))}
          </div>
        )}
      </DndContext>
      {editing && <TaskForm task={editing} onClose={() => setEditingId(null)} />}
    </div>
  );
}

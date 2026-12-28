import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { toast } from 'sonner';
import { BoardColumn } from '@/components/BoardColumn';
import { BoardRangeFilter } from '@/components/BoardRangeFilter';
import { LabelFilter } from '@/components/LabelFilter';
import { TaskCardBody } from '@/components/TaskCard';
import { TaskForm } from '@/components/TaskForm';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useBreakpoint } from '@/hooks/useMediaQuery';
import { useTaskList, useUpdateTask } from '@/hooks/useTasks';
import { boardQuery, STATUSES, STATUS_LABEL, type BoardRange } from '@/lib/board';
import { errorMessage } from '@/lib/errors';
import type { Status, Task } from '@/types';

export function statusAfterDrop(activeTask: Task, overId: string | null): Status | null {
  const target = STATUSES.find((s) => s === overId);
  if (!target || target === activeTask.status) return null;
  return target;
}

interface BoardProps {
  labels?: string[];
  onLabelsChange?: (labels: string[]) => void;
  range?: BoardRange;
  onRangeChange?: (range: BoardRange) => void;
}

export function Board({ labels = [], onLabelsChange, range = 'all', onRangeChange }: BoardProps) {
  const breakpoint = useBreakpoint();
  const { data: tasks = [] } = useTaskList({
    ...boardQuery(range),
    ...(labels.length && { labels }),
  });
  const { mutateAsync: updateTask } = useUpdateTask();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragging = tasks.find((t) => t.id === draggingId);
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
    setDraggingId(null);
    const task = tasks.find((t) => t.id === active.id);
    if (!task) return;
    const status = statusAfterDrop(task, over ? String(over.id) : null);
    if (status) void move(task, status);
  }

  const open = (task: Task) => setEditingId(task.id);
  const isPhone = breakpoint === 'mobile';

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        {onRangeChange && <BoardRangeFilter value={range} onChange={onRangeChange} />}
        {onLabelsChange && <LabelFilter selected={labels} onChange={onLabelsChange} />}
      </div>
      <DndContext
        sensors={sensors}
        onDragStart={({ active }) => setDraggingId(String(active.id))}
        onDragCancel={() => setDraggingId(null)}
        onDragEnd={onDragEnd}
      >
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
                  key={range}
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
                <BoardColumn key={range} status={s} tasks={byStatus(s)} onOpen={open} />
              </div>
            ))}
          </div>
        )}
        <DragOverlay dropAnimation={null}>
          {dragging && (
            <TaskCardBody task={dragging} className="cursor-grabbing p-3 opacity-90 shadow-lg" />
          )}
        </DragOverlay>
      </DndContext>
      {editing && <TaskForm task={editing} onClose={() => setEditingId(null)} />}
    </div>
  );
}

import { useDroppable } from '@dnd-kit/core';
import { TaskCard } from '@/components/TaskCard';
import { STATUS_LABEL } from '@/lib/board';
import type { Status, Task } from '@/types';

interface BoardColumnProps {
  status: Status;
  tasks: Task[];
  onOpen: (task: Task) => void;
  onMove?: (task: Task, status: Status) => void;
  /** Hide the heading (the phone tab already shows name and count). */
  hideHeading?: boolean;
}

export function BoardColumn({ status, tasks, onOpen, onMove, hideHeading }: BoardColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const title = STATUS_LABEL[status];

  return (
    <section
      ref={setNodeRef}
      aria-label={title}
      className={`flex min-h-40 flex-col gap-2 rounded-lg border p-3 ${
        isOver ? 'bg-accent' : 'bg-muted/40'
      }`}
    >
      {!hideHeading && (
        <h2 className="flex items-center justify-between text-sm font-medium">
          {title}
          <span className="text-muted-foreground text-xs">{tasks.length}</span>
        </h2>
      )}
      {tasks.map((task) => (
        <TaskCard key={task.id} task={task} onOpen={onOpen} onMove={onMove} />
      ))}
      {tasks.length === 0 && <p className="text-muted-foreground text-sm">No tasks</p>}
    </section>
  );
}

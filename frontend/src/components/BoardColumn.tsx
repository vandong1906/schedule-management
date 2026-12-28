import { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { TaskCard } from '@/components/TaskCard';
import { Button } from '@/components/ui/button';
import { STATUS_LABEL } from '@/lib/board';
import type { Status, Task } from '@/types';

const PAGE = 20;

interface BoardColumnProps {
  status: Status;
  tasks: Task[];
  onOpen: (task: Task) => void;
  onMove?: (task: Task, status: Status) => void;
  hideHeading?: boolean;
}

export function BoardColumn({ status, tasks, onOpen, onMove, hideHeading }: BoardColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const [visible, setVisible] = useState(PAGE);
  const hidden = tasks.length - visible;
  const title = STATUS_LABEL[status];

  return (
    <section
      ref={setNodeRef}
      aria-label={title}
      className={`flex min-h-40 flex-col gap-2 rounded-lg border p-3 md:max-h-[calc(100svh-10.5rem)] ${
        isOver ? 'bg-accent' : 'bg-muted/40'
      }`}
    >
      {!hideHeading && (
        <h2 className="flex items-center justify-between text-sm font-medium">
          {title}
          <span className="text-muted-foreground text-xs">{tasks.length}</span>
        </h2>
      )}
      <div className="flex flex-col gap-2 md:overflow-y-auto">
        {tasks.slice(0, visible).map((task) => (
          <TaskCard key={task.id} task={task} onOpen={onOpen} onMove={onMove} />
        ))}
        {hidden > 0 && (
          <Button
            variant="outline"
            className="shrink-0"
            onClick={() => setVisible((v) => v + PAGE)}
          >
            Show more ({hidden})
          </Button>
        )}
      </div>
      {tasks.length === 0 && <p className="text-muted-foreground text-sm">No tasks</p>}
    </section>
  );
}

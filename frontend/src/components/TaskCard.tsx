import { useDraggable } from '@dnd-kit/core';
import { MoveRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { STATUSES, STATUS_LABEL } from '@/lib/board';
import { PRIORITY_COLOR, PRIORITY_LABEL } from '@/lib/priority';
import type { Status, Task } from '@/types';

const timeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

function whenText(task: Task): string {
  if (!task.startAt) return 'Unscheduled';
  return timeFormat.format(new Date(task.startAt));
}

interface TaskCardProps {
  task: Task;
  onOpen: (task: Task) => void;
  /** When set (phone), the card shows a "Move to…" menu. */
  onMove?: (task: Task, status: Status) => void;
}

export function TaskCard({ task, onOpen, onMove }: TaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
  });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
        borderLeftColor: PRIORITY_COLOR[task.priority],
      }}
      className={`bg-card flex items-start gap-1 rounded-md border border-l-4 shadow-xs ${
        isDragging ? 'z-10 opacity-80 shadow-md' : ''
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="flex min-w-0 flex-1 touch-manipulation flex-col gap-2 p-3 text-left"
        onClick={() => onOpen(task)}
      >
        <span className="text-sm font-medium break-words">{task.title}</span>
        <span className="flex flex-wrap items-center gap-1">
          <Badge className="text-white" style={{ backgroundColor: PRIORITY_COLOR[task.priority] }}>
            {PRIORITY_LABEL[task.priority]}
          </Badge>
          {task.labels.map((label) => (
            <Badge key={label} variant="outline">
              {label}
            </Badge>
          ))}
        </span>
        <span className="text-muted-foreground text-xs">{whenText(task)}</span>
      </button>
      {onMove && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="mt-1 mr-1 shrink-0"
              aria-label={`Move ${task.title} to…`}
            >
              <MoveRight />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {STATUSES.filter((s) => s !== task.status).map((s) => (
              <DropdownMenuItem key={s} onSelect={() => onMove(task, s)}>
                {STATUS_LABEL[s]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}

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
import { isOverdue, STATUSES, STATUS_LABEL } from '@/lib/board';
import { PRIORITY_COLOR, PRIORITY_LABEL } from '@/lib/priority';
import { cn } from '@/lib/utils';
import type { Status, Task } from '@/types';

const timeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

function whenText(task: Task): string {
  if (!task.startAt) return 'Unscheduled';
  return timeFormat.format(new Date(task.startAt));
}

interface TaskCardProps {
  task: Task;
  onOpen: (task: Task) => void;
  onMove?: (task: Task, status: Status) => void;
}

export function TaskCardBody({ task, className }: { task: Task; className?: string }) {
  return (
    <div
      style={{ borderLeftColor: PRIORITY_COLOR[task.priority] }}
      className={cn(
        'bg-card flex flex-col gap-2 rounded-md border border-l-4 text-left',
        className,
      )}
    >
      <span className="text-sm font-medium break-words">{task.title}</span>
      <span className="flex flex-wrap items-center gap-1">
        <Badge className="text-white" style={{ backgroundColor: PRIORITY_COLOR[task.priority] }}>
          {PRIORITY_LABEL[task.priority]}
        </Badge>
        {isOverdue(task) && (
          <Badge variant="outline" className="border-destructive text-destructive">
            Overdue
          </Badge>
        )}
        {task.labels.map((label) => (
          <Badge key={label} variant="outline">
            {label}
          </Badge>
        ))}
      </span>
      <span className="text-muted-foreground text-xs">{whenText(task)}</span>
    </div>
  );
}

export function TaskCard({ task, onOpen, onMove }: TaskCardProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: task.id });

  return (
    <div
      ref={setNodeRef}
      className={cn('relative shrink-0 rounded-md shadow-xs', isDragging && 'opacity-40')}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="block w-full touch-manipulation text-left"
        onClick={() => onOpen(task)}
      >
        <TaskCardBody task={task} className={cn('p-3', onMove && 'pr-12')} />
      </button>
      {onMove && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-1 right-1"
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

import { useEffect, useRef, useState } from 'react';
import { Draggable } from '@fullcalendar/interaction';
import { PanelLeft } from 'lucide-react';
import { TaskForm } from '@/components/TaskForm';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useBreakpoint } from '@/hooks/useMediaQuery';
import { useUnscheduled } from '@/hooks/useTasks';
import type { Task } from '@/types';

function UnscheduledList({ tasks, onSelect }: { tasks: Task[]; onSelect: (task: Task) => void }) {
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const draggable = new Draggable(el, {
      itemSelector: '.unscheduled-item',
      eventData: (item) => ({
        id: item.dataset.taskId,
        title: item.dataset.title,
        duration: '01:00',
        color: item.dataset.color,
      }),
    });
    return () => draggable.destroy();
  }, []);

  return (
    <ul ref={ref} className="flex flex-col gap-2">
      {tasks.length === 0 && (
        <li className="text-muted-foreground text-sm">No unscheduled tasks</li>
      )}
      {tasks.map((task) => (
        <li
          key={task.id}
          className="unscheduled-item cursor-grab rounded-md border-l-4 bg-card shadow-xs"
          style={{ borderLeftColor: task.color }}
          data-task-id={task.id}
          data-title={task.title}
          data-color={task.color}
        >
          <button
            type="button"
            className="w-full px-3 py-2 text-left text-sm"
            onClick={() => onSelect(task)}
          >
            {task.title}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function UnscheduledSidebar() {
  const breakpoint = useBreakpoint();
  const { data: tasks = [] } = useUnscheduled();
  const [editing, setEditing] = useState<Task | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [expanded, setExpanded] = useState(true);

  const select = (task: Task) => {
    setSheetOpen(false);
    setEditing(task);
  };

  const form = editing && <TaskForm task={editing} onClose={() => setEditing(null)} />;

  if (breakpoint === 'mobile') {
    return (
      <>
        <Button variant="outline" onClick={() => setSheetOpen(true)}>
          Unscheduled ({tasks.length})
        </Button>
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetContent side="bottom" className="max-h-[70vh]">
            <SheetHeader>
              <SheetTitle>Unscheduled</SheetTitle>
              <SheetDescription className="sr-only">
                Tasks without a time. Press and hold, then drag onto the calendar.
              </SheetDescription>
            </SheetHeader>
            <div className="overflow-y-auto p-4">
              <UnscheduledList tasks={tasks} onSelect={select} />
            </div>
          </SheetContent>
        </Sheet>
        {form}
      </>
    );
  }

  const collapsible = breakpoint === 'tablet';
  return (
    <aside aria-label="Unscheduled tasks" className="flex w-[260px] shrink-0 flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="font-medium">Unscheduled ({tasks.length})</h2>
        {collapsible && (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle unscheduled"
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
          >
            <PanelLeft />
          </Button>
        )}
      </div>
      {(!collapsible || expanded) && <UnscheduledList tasks={tasks} onSelect={select} />}
      {form}
    </aside>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Draggable } from '@fullcalendar/interaction';
import { PanelLeft, X } from 'lucide-react';
import { TaskForm } from '@/components/TaskForm';
import { Button } from '@/components/ui/button';
import { useBreakpoint } from '@/hooks/useMediaQuery';
import { useUnscheduled } from '@/hooks/useTasks';
import { PRIORITY_COLOR } from '@/lib/priority';
import type { Task } from '@/types';

function UnscheduledList({ tasks, onSelect }: { tasks: Task[]; onSelect: (task: Task) => void }) {
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const draggable = new Draggable(el, {
      itemSelector: '.unscheduled-item',
      longPressDelay: 300,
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
          className="unscheduled-item cursor-pointer rounded-md border-l-4 bg-card shadow-xs"
          style={{ borderLeftColor: PRIORITY_COLOR[task.priority] }}
          data-task-id={task.id}
          data-title={task.title}
          data-color={PRIORITY_COLOR[task.priority]}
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
        <Button variant="outline" onClick={() => setSheetOpen((v) => !v)}>
          Unscheduled ({tasks.length})
        </Button>
        {sheetOpen && (
          <section
            aria-label="Unscheduled tasks"
            className="bg-background fixed inset-x-0 bottom-16 z-30 max-h-[40vh] overflow-y-auto rounded-t-xl border-t p-4 shadow-lg"
          >
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-medium">Unscheduled</h2>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close unscheduled"
                onClick={() => setSheetOpen(false)}
              >
                <X />
              </Button>
            </div>
            <p className="text-muted-foreground mb-2 text-xs">
              Press and hold a task, then drag it onto the calendar.
            </p>
            <UnscheduledList tasks={tasks} onSelect={select} />
          </section>
        )}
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

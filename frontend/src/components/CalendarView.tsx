import { useEffect, useMemo, useRef, useState } from 'react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import type {
  DatesSetArg,
  DayHeaderContentArg,
  EventClickArg,
  EventContentArg,
  EventDropArg,
  EventInput,
} from '@fullcalendar/core';
import type { EventReceiveArg, EventResizeDoneArg } from '@fullcalendar/interaction';
import { toast } from 'sonner';
import { LabelFilter } from '@/components/LabelFilter';
import { TaskForm } from '@/components/TaskForm';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useBreakpoint, type Breakpoint } from '@/hooks/useMediaQuery';
import { useTaskList, useUpdateTask } from '@/hooks/useTasks';
import { endOfDay, endWithinDay } from '@/lib/datetime';
import { errorMessage } from '@/lib/errors';
import { PRIORITY_COLOR } from '@/lib/priority';
import { cn } from '@/lib/utils';
import type { Task, TaskInput } from '@/types';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const MAX_BADGES = 2;
const TIME_FORMAT = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } as const;

const VIEWS = [
  { value: 'dayGridMonth', label: 'Month' },
  { value: 'timeGridWeek', label: 'Week' },
  { value: 'timeGridDay', label: 'Day' },
];

export function initialViewFor(breakpoint: Breakpoint): string {
  return breakpoint === 'mobile' ? 'timeGridDay' : 'timeGridWeek';
}

interface EventTimes {
  start: Date | null;
  end: Date | null;
  allDay: boolean;
}

/** New `startAt`/`endAt` (ISO UTC) for a dragged, resized or dropped event. */
export function toPatchFromEventChange(event: EventTimes): { startAt: string; endAt: string } {
  if (!event.start) throw new Error('Event has no start');
  // Dropped on a day, a task takes that whole day; otherwise it keeps its length.
  const end = event.allDay
    ? endOfDay(event.start)
    : endWithinDay(event.start, event.end ?? new Date(event.start.getTime() + HOUR));
  return { startAt: event.start.toISOString(), endAt: end.toISOString() };
}

type UpdateFn = (vars: { id: string; patch: Partial<TaskInput> }) => Promise<unknown>;

/** Save a drop/resize; on failure undo it on the calendar and tell the user. */
export async function handleEventChange(
  info: { event: EventTimes & { id: string }; revert: () => void },
  update: UpdateFn,
): Promise<void> {
  try {
    await update({ id: info.event.id, patch: toPatchFromEventChange(info.event) });
  } catch (err) {
    info.revert();
    toast.error(errorMessage(err));
  }
}

/** The API has no all-day flag: a task from midnight to midnight is an all-day task. */
function isAllDay(start: Date, end: Date): boolean {
  const isMidnight = (d: Date) => d.getHours() === 0 && d.getMinutes() === 0;
  return isMidnight(start) && isMidnight(end) && end > start;
}

export function toEvents(tasks: Task[]): EventInput[] {
  return tasks
    .filter((t) => t.startAt && t.endAt)
    .map((t) => {
      const start = new Date(t.startAt!);
      const end = endWithinDay(start, new Date(t.endAt!));
      const allDay = isAllDay(start, end);
      return {
        id: t.id,
        title: t.title,
        start: start.toISOString(),
        end: end.toISOString(),
        allDay,
        durationEditable: !allDay,
        backgroundColor: PRIORITY_COLOR[t.priority],
        borderColor: PRIORITY_COLOR[t.priority],
        classNames: t.status === 'DONE' ? ['opacity-50'] : [],
        extendedProps: { labels: t.labels },
      };
    });
}

function renderEventContent(arg: EventContentArg) {
  const labels = (arg.event.extendedProps.labels as string[] | undefined) ?? [];
  return (
    <div className="flex min-w-0 flex-col gap-0.5 overflow-hidden px-1 text-xs">
      <span className="truncate font-medium">{arg.event.title}</span>
      {arg.timeText && <span className="truncate text-[11px] opacity-90">{arg.timeText}</span>}
      {labels.length > 0 && (
        <span className="flex flex-wrap gap-0.5">
          {labels.slice(0, MAX_BADGES).map((l) => (
            <Badge key={l} variant="secondary" className="h-4 px-1 text-[10px]">
              {l}
            </Badge>
          ))}
          {labels.length > MAX_BADGES && (
            <Badge variant="secondary" className="h-4 px-1 text-[10px]">
              +{labels.length - MAX_BADGES}
            </Badge>
          )}
        </span>
      )}
    </div>
  );
}

/** "MON" over a big "28"; month view shows only the weekday, as its cells have the dates. */
function renderDayHeader(arg: DayHeaderContentArg) {
  const weekday = arg.date.toLocaleDateString('en-US', { weekday: 'short' });
  const isMonth = arg.view.type === 'dayGridMonth';
  return (
    <div className="flex flex-col items-center gap-1 py-1.5">
      <span className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
        {weekday}
      </span>
      {!isMonth && (
        <span
          className={cn(
            'flex size-8 items-center justify-center rounded-full text-lg font-semibold',
            arg.isToday && 'bg-primary text-primary-foreground',
          )}
        >
          {arg.date.getDate()}
        </span>
      )}
    </div>
  );
}

function initialRange() {
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  from.setDate(from.getDate() - 7);
  const to = new Date(from.getTime() + 42 * DAY);
  return { from: from.toISOString(), to: to.toISOString() };
}

interface CalendarViewProps {
  labels: string[];
  onLabelsChange: (labels: string[]) => void;
}

export function CalendarView({ labels, onLabelsChange }: CalendarViewProps) {
  const breakpoint = useBreakpoint();
  const isPhone = breakpoint === 'mobile';
  const calendarRef = useRef<FullCalendar>(null);
  const [range, setRange] = useState(initialRange);
  const [view, setView] = useState(() => initialViewFor(breakpoint));
  const [editing, setEditing] = useState<Task | null>(null);
  const { data: tasks = [] } = useTaskList({ ...range, labels });
  const { mutateAsync: updateTask } = useUpdateTask();

  const events = useMemo(() => toEvents(tasks), [tasks]);

  useEffect(() => {
    calendarRef.current?.getApi().changeView(initialViewFor(breakpoint));
  }, [breakpoint]);

  function onDatesSet(arg: DatesSetArg) {
    setView(arg.view.type);
    const from = arg.start.toISOString();
    const to = arg.end.toISOString();
    setRange((prev) => (prev.from === from && prev.to === to ? prev : { from, to }));
  }

  function onChange(info: EventDropArg | EventResizeDoneArg) {
    const { start, end, allDay } = info.event;
    void handleEventChange(info, updateTask);
    // Stretched into the next day: show the shortened task at once.
    if (start && end && !allDay && endWithinDay(start, end) < end) {
      info.event.setEnd(endWithinDay(start, end));
    }
  }

  function onReceive(info: EventReceiveArg) {
    // The refetched list renders the scheduled task, so drop the temporary event.
    const { id, start, end, allDay } = info.event;
    info.event.remove();
    void handleEventChange({ event: { id, start, end, allDay }, revert: () => {} }, updateTask);
  }

  function onEventClick(info: EventClickArg) {
    setEditing(tasks.find((t) => t.id === info.event.id) ?? null);
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      <LabelFilter selected={labels} onChange={onLabelsChange} />
      {isPhone && (
        <Select value={view} onValueChange={(v) => calendarRef.current?.getApi().changeView(v)}>
          <SelectTrigger aria-label="Calendar view" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {VIEWS.map((v) => (
              <SelectItem key={v.value} value={v.value}>
                {v.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <FullCalendar
        ref={calendarRef}
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView={initialViewFor(breakpoint)}
        headerToolbar={
          isPhone
            ? { left: 'prev', center: 'title', right: 'next' }
            : {
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth,timeGridWeek,timeGridDay',
              }
        }
        buttonText={{ today: 'Today', month: 'Month', week: 'Week', day: 'Day' }}
        height={isPhone ? 'calc(100svh - 18rem)' : 'calc(100svh - 12rem)'}
        longPressDelay={300}
        eventLongPressDelay={300}
        selectLongPressDelay={300}
        editable
        droppable
        nowIndicator
        scrollTime="07:00:00"
        allDayText="All day"
        slotLabelFormat={TIME_FORMAT}
        eventTimeFormat={TIME_FORMAT}
        eventDisplay="block"
        dayHeaderContent={renderDayHeader}
        events={events}
        eventContent={renderEventContent}
        datesSet={onDatesSet}
        eventDrop={onChange}
        eventResize={onChange}
        eventReceive={onReceive}
        eventClick={onEventClick}
      />
      {editing && <TaskForm task={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

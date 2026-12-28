import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTaskSearch } from '@/hooks/useTasks';
import { errorMessage } from '@/lib/errors';
import { PRIORITY_COLOR } from '@/lib/priority';
import type { Task } from '@/types';

const DELAY = 250;

function formatWhen(task: Task): string {
  if (!task.startAt || !task.endAt) return 'No time';
  const start = new Date(task.startAt);
  const time = (date: Date) => date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const day = start.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
  return `${day}, ${time(start)} – ${time(new Date(task.endAt))}`;
}

export function OldTaskSearch({ onPick }: { onPick: (task: Task) => void }) {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const { data: found, error } = useTaskSearch(query);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), DELAY);
    return () => clearTimeout(timer);
  }, [text]);

  function pick(task: Task) {
    setText('');
    setQuery('');
    onPick(task);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="old-task-search">Copy from an old task</Label>
      <Input
        id="old-task-search"
        type="search"
        autoComplete="off"
        maxLength={200}
        placeholder="Search by title"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.preventDefault();
        }}
      />
      {error && <p className="text-destructive text-sm">{errorMessage(error)}</p>}
      {found?.length === 0 && <p className="text-muted-foreground text-sm">No old tasks found</p>}
      {found && found.length > 0 && (
        <ul className="max-h-48 divide-y overflow-y-auto rounded-md border">
          {found.map((task) => (
            <li key={task.id}>
              <button
                type="button"
                onClick={() => pick(task)}
                className="hover:bg-muted focus-visible:bg-muted flex w-full flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2 text-left text-sm outline-none"
              >
                <span
                  aria-hidden
                  className="size-3 shrink-0 rounded-full"
                  style={{ backgroundColor: PRIORITY_COLOR[task.priority] }}
                />
                <span className="min-w-0 font-medium break-words">{task.title}</span>
                <span className="text-muted-foreground">{formatWhen(task)}</span>
                {task.labels.map((label) => (
                  <Badge key={label} variant="secondary">
                    {label}
                  </Badge>
                ))}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

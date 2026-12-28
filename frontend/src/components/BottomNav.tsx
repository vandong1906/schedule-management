import { CalendarDays, Columns3, Plus } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { CatPerch } from '@/components/CatPerch';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const tabs = [
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/board', label: 'Board', icon: Columns3 },
];

export function BottomNav({ onNewTask }: { onNewTask?: () => void }) {
  return (
    <>
      <CatPerch className="fixed right-4 bottom-20 z-20" catClassName="-mb-1 h-10 w-12">
        <Button
          size="icon-lg"
          aria-label="New task"
          onClick={onNewTask}
          className="size-14 rounded-full shadow-lg"
        >
          <Plus className="size-6" />
        </Button>
      </CatPerch>
      <nav
        aria-label="Main"
        className="bg-background fixed inset-x-0 bottom-0 z-10 flex h-16 border-t"
      >
        {tabs.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'text-muted-foreground flex flex-1 flex-col items-center justify-center gap-1 text-xs',
                isActive && 'text-foreground font-medium',
              )
            }
          >
            <Icon className="size-5" />
            {label}
          </NavLink>
        ))}
      </nav>
    </>
  );
}

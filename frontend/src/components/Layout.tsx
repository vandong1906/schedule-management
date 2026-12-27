import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { BottomNav } from '@/components/BottomNav';
import { TaskForm } from '@/components/TaskForm';
import { Button } from '@/components/ui/button';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

export function Layout() {
  const isMobile = useIsMobile();
  const { logout } = useAuth();
  const [formOpen, setFormOpen] = useState(false);

  const logoutButton = (
    <Button variant="ghost" size="icon" aria-label="Log out" onClick={() => void logout()}>
      <LogOut />
    </Button>
  );

  return (
    <div className="flex min-h-svh flex-col">
      {isMobile ? (
        <header className="flex h-12 items-center justify-between border-b px-4">
          <span className="font-semibold">Schedule</span>
          {logoutButton}
        </header>
      ) : (
        <header className="flex h-14 items-center gap-6 border-b px-6">
          <span className="font-semibold">Schedule</span>
          <nav aria-label="Top" className="flex gap-4">
            {['calendar', 'board'].map((path) => (
              <NavLink
                key={path}
                to={`/${path}`}
                className={({ isActive }) =>
                  cn('text-muted-foreground text-sm', isActive && 'text-foreground font-medium')
                }
              >
                {path === 'calendar' ? 'Calendar' : 'Board'}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Button onClick={() => setFormOpen(true)}>+ New task</Button>
            {logoutButton}
          </div>
        </header>
      )}
      <main className={cn('flex-1 p-4', isMobile && 'pb-36')}>
        <Outlet />
      </main>
      {isMobile && <BottomNav onNewTask={() => setFormOpen(true)} />}
      {formOpen && <TaskForm onClose={() => setFormOpen(false)} />}
    </div>
  );
}

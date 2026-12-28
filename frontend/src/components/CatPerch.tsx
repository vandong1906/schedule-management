import type { ReactNode } from 'react';
import { PeekingCat } from '@/components/CatArt';
import { cn } from '@/lib/utils';

interface CatPerchProps {
  children: ReactNode;
  className?: string;
  catClassName?: string;
}

export function CatPerch({ children, className, catClassName }: CatPerchProps) {
  return (
    <div className={cn('group/perch', className)}>
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 overflow-hidden',
          catClassName,
        )}
      >
        <PeekingCat className="cat-peek w-full" />
      </div>
      {children}
    </div>
  );
}

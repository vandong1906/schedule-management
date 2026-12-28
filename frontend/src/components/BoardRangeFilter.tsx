import { Button } from '@/components/ui/button';
import { BOARD_RANGES, type BoardRange } from '@/lib/board';
import { cn } from '@/lib/utils';

interface BoardRangeFilterProps {
  value: BoardRange;
  onChange: (range: BoardRange) => void;
}

export function BoardRangeFilter({ value, onChange }: BoardRangeFilterProps) {
  return (
    <div
      role="group"
      aria-label="Show tasks from"
      className="bg-muted flex w-fit gap-0.5 rounded-lg p-[3px]"
    >
      {BOARD_RANGES.map((r) => (
        <Button
          key={r.value}
          variant="ghost"
          size="sm"
          aria-pressed={r.value === value}
          className={cn(
            'text-muted-foreground px-3',
            r.value === value && 'bg-background text-foreground hover:bg-background shadow-sm',
          )}
          onClick={() => onChange(r.value)}
        >
          {r.label}
        </Button>
      ))}
    </div>
  );
}

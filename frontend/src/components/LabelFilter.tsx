import { Button } from '@/components/ui/button';
import { useLabels } from '@/hooks/useLabels';

interface LabelFilterProps {
  selected: string[];
  onChange: (value: string[]) => void;
}

export function LabelFilter({ selected, onChange }: LabelFilterProps) {
  const { data: labels = [] } = useLabels();
  if (labels.length === 0) return null;

  function toggle(label: string) {
    onChange(selected.includes(label) ? selected.filter((l) => l !== label) : [...selected, label]);
  }

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by label">
      {labels.map((label) => {
        const active = selected.includes(label);
        return (
          <Button
            key={label}
            type="button"
            size="sm"
            variant={active ? 'default' : 'outline'}
            aria-pressed={active}
            onClick={() => toggle(label)}
          >
            {label}
          </Button>
        );
      })}
    </div>
  );
}

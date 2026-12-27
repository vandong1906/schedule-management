import { useId, useState, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

const MAX_LABELS = 10;
const MAX_LENGTH = 30;

interface LabelInputProps {
  value: string[];
  onChange: (value: string[]) => void;
  suggestions: string[];
}

export function LabelInput({ value, onChange, suggestions }: LabelInputProps) {
  const [text, setText] = useState('');
  const listId = useId();

  function commit() {
    const label = text.trim().toLowerCase();
    if (!label) return;
    setText('');
    if (label.length > MAX_LENGTH || value.includes(label) || value.length >= MAX_LABELS) return;
    onChange([...value, label]);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      commit();
    } else if (event.key === 'Backspace' && text === '' && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {value.map((label) => (
            <Badge key={label} variant="secondary" className="gap-1">
              {label}
              <button
                type="button"
                aria-label={`Remove ${label}`}
                onClick={() => onChange(value.filter((l) => l !== label))}
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
      <Input
        aria-label="Labels"
        placeholder="Add a label and press Enter"
        value={text}
        list={listId}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={commit}
      />
      <datalist id={listId}>
        {suggestions
          .filter((s) => !value.includes(s))
          .map((s) => (
            <option key={s} value={s} />
          ))}
      </datalist>
    </div>
  );
}

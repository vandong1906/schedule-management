import { Board } from '@/components/Board';
import { useBoardRangeParam } from '@/hooks/useBoardRangeParam';
import { useLabelFilterParam } from '@/hooks/useLabelFilterParam';

export function BoardPage() {
  const [labels, setLabels] = useLabelFilterParam();
  const [range, setRange] = useBoardRangeParam();
  return (
    <Board labels={labels} onLabelsChange={setLabels} range={range} onRangeChange={setRange} />
  );
}

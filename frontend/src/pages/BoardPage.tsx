import { Board } from '@/components/Board';
import { useLabelFilterParam } from '@/hooks/useLabelFilterParam';

export function BoardPage() {
  const [labels, setLabels] = useLabelFilterParam();
  return <Board labels={labels} onLabelsChange={setLabels} />;
}

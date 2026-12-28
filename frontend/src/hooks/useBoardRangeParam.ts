import { useSearchParams } from 'react-router-dom';
import { BOARD_RANGES, type BoardRange } from '@/lib/board';

export function useBoardRangeParam(): [BoardRange, (range: BoardRange) => void] {
  const [params, setParams] = useSearchParams();
  const range = BOARD_RANGES.find((r) => r.value === params.get('range'))?.value ?? 'week';

  const setRange = (value: BoardRange) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('range', value);
        return next;
      },
      { replace: true },
    );

  return [range, setRange];
}

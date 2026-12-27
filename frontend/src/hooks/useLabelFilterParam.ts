import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

/** Label filter selection kept in the URL as `?labels=study,document`. */
export function useLabelFilterParam(): [string[], (labels: string[]) => void] {
  const [params, setParams] = useSearchParams();
  const raw = params.get('labels');
  const selected = raw ? raw.split(',').filter(Boolean) : [];

  const setSelected = useCallback(
    (labels: string[]) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (labels.length) next.set('labels', labels.join(','));
          else next.delete('labels');
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  return [selected, setSelected];
}

import { useQuery } from '@tanstack/react-query';
import { listLabels } from '@/api/labels';

export function useLabels() {
  return useQuery({ queryKey: ['labels'], queryFn: listLabels });
}

import { apiFetch } from '@/api/client';

export async function listLabels(): Promise<string[]> {
  const { labels } = await apiFetch<{ labels: string[] }>('/labels');
  return labels;
}

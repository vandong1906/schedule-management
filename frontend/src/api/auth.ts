import { apiFetch } from '@/api/client';
import type { User } from '@/types';

export async function getMe(): Promise<User> {
  const { user } = await apiFetch<{ user: User }>('/auth/me');
  return user;
}

export async function login(email: string, password: string): Promise<User> {
  const { user } = await apiFetch<{ user: User }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  return user;
}

export async function register(name: string, email: string, password: string): Promise<User> {
  const { user } = await apiFetch<{ user: User }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
  return user;
}

export async function logout(): Promise<void> {
  await apiFetch<void>('/auth/logout', { method: 'POST' });
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as authApi from '@/api/auth';
import { ApiError } from '@/api/client';
import type { User } from '@/types';

const ME_KEY = ['me'];

async function fetchMe(): Promise<User | null> {
  try {
    return await authApi.getMe();
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export function useAuth() {
  const queryClient = useQueryClient();

  const me = useQuery({ queryKey: ME_KEY, queryFn: fetchMe, retry: false, staleTime: Infinity });

  const loginMutation = useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      authApi.login(email, password),
    onSuccess: (user) => queryClient.setQueryData(ME_KEY, user),
  });

  const registerMutation = useMutation({
    mutationFn: ({ name, email, password }: { name: string; email: string; password: string }) =>
      authApi.register(name, email, password),
    onSuccess: (user) => queryClient.setQueryData(ME_KEY, user),
  });

  const logoutMutation = useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => {
      queryClient.setQueryData(ME_KEY, null);
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== ME_KEY[0] });
    },
  });

  return {
    user: me.data ?? null,
    isLoading: me.isLoading,
    login: (email: string, password: string) => loginMutation.mutateAsync({ email, password }),
    register: (name: string, email: string, password: string) =>
      registerMutation.mutateAsync({ name, email, password }),
    logout: () => logoutMutation.mutateAsync(),
  };
}

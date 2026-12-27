import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Navigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';

const loginSchema = z.object({
  name: z.string().optional(),
  email: z.email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(72),
});

type FormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { user, isLoading, login, register: registerUser } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [serverError, setServerError] = useState<string | null>(null);
  const isRegister = mode === 'register';

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(isRegister ? registerSchema : loginSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  if (isLoading) return null;
  if (user) return <Navigate to="/calendar" replace />;

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      if (isRegister) await registerUser(values.name ?? '', values.email, values.password);
      else await login(values.email, values.password);
    } catch (error) {
      setServerError(error instanceof Error ? error.message : 'Something went wrong');
    }
  };

  const switchMode = () => {
    setMode(isRegister ? 'login' : 'register');
    setServerError(null);
    reset();
  };

  return (
    <div className="flex min-h-svh items-start justify-center md:items-center md:p-6">
      <form
        noValidate
        onSubmit={(event) => void handleSubmit(onSubmit)(event)}
        className="flex w-full flex-col gap-4 p-6 md:max-w-[400px] md:rounded-xl md:border md:shadow-sm"
      >
        <h1 className="text-xl font-semibold">{isRegister ? 'Create an account' : 'Log in'}</h1>

        {isRegister && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" autoComplete="name" {...register('name')} />
            {errors.name && <p className="text-destructive text-sm">{errors.name.message}</p>}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" {...register('email')} />
          {errors.email && <p className="text-destructive text-sm">{errors.email.message}</p>}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            {...register('password')}
          />
          {errors.password && <p className="text-destructive text-sm">{errors.password.message}</p>}
        </div>

        {serverError && (
          <p role="alert" className="text-destructive text-sm">
            {serverError}
          </p>
        )}

        <Button type="submit" disabled={isSubmitting}>
          {isRegister ? 'Register' : 'Log in'}
        </Button>
        <Button type="button" variant="link" onClick={switchMode}>
          {isRegister ? 'Back to log in' : 'Create an account'}
        </Button>
      </form>
    </div>
  );
}

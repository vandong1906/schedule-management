import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '@/App';
import { LoginPage } from '@/pages/LoginPage';
import { jsonResponse, renderWithProviders } from '@/test/utils';

const user = { id: 'u1', email: 'a@b.com', name: 'Ann' };

function mockFetch() {
  return vi.mocked(fetch);
}

describe('LoginPage', () => {
  it('posts credentials to /api/auth/login', async () => {
    mockFetch().mockImplementation((input) =>
      Promise.resolve(
        String(input).endsWith('/auth/me')
          ? jsonResponse(401, { error: 'Unauthorized' })
          : jsonResponse(200, { user }),
      ),
    );
    renderWithProviders(<LoginPage />, '/login');

    await userEvent.type(await screen.findByLabelText('Email'), 'a@b.com');
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    await waitFor(() => {
      const call = mockFetch().mock.calls.find(([url]) => url === '/api/auth/login');
      expect(call).toBeDefined();
      expect(call?.[1]?.method).toBe('POST');
      expect(JSON.parse(String(call?.[1]?.body))).toEqual({
        email: 'a@b.com',
        password: 'password123',
      });
    });
  });

  it('shows the API error on 401', async () => {
    mockFetch().mockImplementation((input) =>
      Promise.resolve(
        String(input).endsWith('/auth/me')
          ? jsonResponse(401, { error: 'Unauthorized' })
          : jsonResponse(401, { error: 'Invalid email or password' }),
      ),
    );
    renderWithProviders(<LoginPage />, '/login');

    await userEvent.type(await screen.findByLabelText('Email'), 'a@b.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrongpass1');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
  });

  it('register mode shows the name field and posts to /api/auth/register', async () => {
    mockFetch().mockImplementation((input) =>
      Promise.resolve(
        String(input).endsWith('/auth/me')
          ? jsonResponse(401, { error: 'Unauthorized' })
          : jsonResponse(201, { user }),
      ),
    );
    renderWithProviders(<LoginPage />, '/login');

    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Create an account' }));
    await userEvent.type(screen.getByLabelText('Name'), 'Ann');
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.com');
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Register' }));

    await waitFor(() => {
      const call = mockFetch().mock.calls.find(([url]) => url === '/api/auth/register');
      expect(call).toBeDefined();
      expect(JSON.parse(String(call?.[1]?.body))).toEqual({
        name: 'Ann',
        email: 'a@b.com',
        password: 'password123',
      });
    });
  });

  it('register mode rejects a short password without calling the API', async () => {
    mockFetch().mockResolvedValue(jsonResponse(401, { error: 'Unauthorized' }));
    renderWithProviders(<LoginPage />, '/login');

    await userEvent.click(await screen.findByRole('button', { name: 'Create an account' }));
    await userEvent.type(screen.getByLabelText('Name'), 'Ann');
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.com');
    await userEvent.type(screen.getByLabelText('Password'), 'short');
    await userEvent.click(screen.getByRole('button', { name: 'Register' }));

    expect(await screen.findByText('Password must be at least 8 characters')).toBeInTheDocument();
    expect(mockFetch().mock.calls.some(([url]) => url === '/api/auth/register')).toBe(false);
  });

  it('lands on /calendar after a successful login', async () => {
    let loggedIn = false;
    mockFetch().mockImplementation((input) => {
      const url = String(input);
      if (url === '/api/auth/login') {
        loggedIn = true;
        return Promise.resolve(jsonResponse(200, { user }));
      }
      return Promise.resolve(
        loggedIn ? jsonResponse(200, { user }) : jsonResponse(401, { error: 'Unauthorized' }),
      );
    });
    renderWithProviders(<App />, '/login');

    await userEvent.type(await screen.findByLabelText('Email'), 'a@b.com');
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('heading', { name: 'Unscheduled (0)' })).toBeInTheDocument();
  });
});

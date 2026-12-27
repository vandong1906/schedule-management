import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '@/App';
import { setViewport } from '@/test/setup';
import { jsonResponse, renderWithProviders } from '@/test/utils';

const user = { id: 'u1', email: 'a@b.com', name: 'Ann' };

describe('App', () => {
  it('redirects to the login page when /api/auth/me returns 401', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse(401, { error: 'Unauthorized' }));
    renderWithProviders(<App />, '/calendar');

    expect(await screen.findByRole('button', { name: 'Log in' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  describe('layout when logged in', () => {
    beforeEach(() => {
      vi.mocked(fetch).mockResolvedValue(jsonResponse(200, { user }));
    });

    it('phone: shows the bottom nav and hides the top nav links', async () => {
      setViewport(375);
      renderWithProviders(<App />, '/calendar');

      const bottom = await screen.findByRole('navigation', { name: 'Main' });
      expect(bottom).toBeVisible();
      expect(screen.getByRole('button', { name: 'New task' })).toBeInTheDocument();
      expect(screen.queryByRole('navigation', { name: 'Top' })).not.toBeInTheDocument();
      expect(screen.getAllByRole('link', { name: 'Calendar' })).toHaveLength(1);
    });

    it('desktop: shows the top nav links and hides the bottom nav', async () => {
      setViewport(1280);
      renderWithProviders(<App />, '/calendar');

      const top = await screen.findByRole('navigation', { name: 'Top' });
      expect(top).toBeVisible();
      expect(screen.getByRole('button', { name: '+ New task' })).toBeInTheDocument();
      expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument();
    });

    it('logout lands on the login page', async () => {
      renderWithProviders(<App />, '/calendar');

      await userEvent.click(await screen.findByRole('button', { name: 'Log out' }));

      expect(await screen.findByRole('button', { name: 'Log in' })).toBeInTheDocument();
      await waitFor(() => {
        const call = vi.mocked(fetch).mock.calls.find(([url]) => url === '/api/auth/logout');
        expect(call?.[1]?.method).toBe('POST');
      });
    });
  });
});

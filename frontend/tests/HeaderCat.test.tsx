import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HeaderCat } from '@/components/HeaderCat';

describe('HeaderCat', () => {
  it('shows hearts only after the cat is petted', async () => {
    render(<HeaderCat />);
    expect(screen.queryByTestId('cat-hearts')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Pet the cat' }));
    expect(screen.getByTestId('cat-hearts')).toBeInTheDocument();
  });
});

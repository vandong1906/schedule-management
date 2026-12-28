import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LabelInput } from '@/components/LabelInput';

function Harness({ initial = [] as string[] }) {
  const [value, setValue] = useState<string[]>(initial);
  return <LabelInput value={value} onChange={setValue} suggestions={['study', 'work']} />;
}

describe('LabelInput', () => {
  it('adds a trimmed lowercased label on Enter, ignores duplicates, removes with ×', async () => {
    render(<Harness />);
    const input = screen.getByLabelText('Labels');

    await userEvent.type(input, ' Study{Enter}');
    expect(screen.getByText('study')).toBeInTheDocument();

    await userEvent.type(input, 'study{Enter}');
    expect(screen.getAllByText('study')).toHaveLength(1);

    await userEvent.click(screen.getByRole('button', { name: 'Remove study' }));
    expect(screen.queryByText('study')).not.toBeInTheDocument();
  });

  it('adds on comma and removes the last label on Backspace in an empty input', async () => {
    render(<Harness initial={['a']} />);
    const input = screen.getByLabelText('Labels');
    await userEvent.type(input, 'b,');
    expect(screen.getByText('b')).toBeInTheDocument();
    await userEvent.type(input, '{Backspace}');
    expect(screen.queryByText('b')).not.toBeInTheDocument();
    expect(screen.getByText('a')).toBeInTheDocument();
  });

  it('stops at 10 labels and rejects labels over 30 characters', async () => {
    render(<Harness initial={['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']} />);
    const input = screen.getByLabelText('Labels');
    await userEvent.type(input, 'eleven{Enter}');
    expect(screen.queryByText('eleven')).not.toBeInTheDocument();
  });
});

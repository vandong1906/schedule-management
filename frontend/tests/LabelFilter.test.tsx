import { useState } from 'react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LabelFilter } from '@/components/LabelFilter';
import { jsonResponse, renderWithProviders } from '@/test/utils';

function Harness({ onChange }: { onChange: (v: string[]) => void }) {
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <LabelFilter
      selected={selected}
      onChange={(v) => {
        setSelected(v);
        onChange(v);
      }}
    />
  );
}

describe('LabelFilter', () => {
  beforeEach(() => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse(200, { labels: ['study', 'work'] }));
  });

  it('toggles a chip on and off', async () => {
    const onChange = vi.fn();
    renderWithProviders(<Harness onChange={onChange} />);
    const chip = await screen.findByRole('button', { name: 'study' });
    expect(chip).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(chip);
    expect(onChange).toHaveBeenLastCalledWith(['study']);
    expect(chip).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(chip);
    expect(onChange).toHaveBeenLastCalledWith([]);
  });
});

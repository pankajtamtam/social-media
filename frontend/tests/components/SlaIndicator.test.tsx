import { describe, it, expect } from 'vitest';
import { renderWithProviders } from '../helpers/render';
import { SlaIndicator } from '@/components/common/SlaIndicator';

describe('SlaIndicator', () => {
  it('renders nothing when dueAt is missing', () => {
    const { container } = renderWithProviders(<SlaIndicator dueAt={null} />);
    expect(container.textContent).toBe('');
  });

  it('shows a breached message when dueAt is in the past', () => {
    const past = new Date(Date.now() - 60 * 60_000).toISOString();
    const { getByText } = renderWithProviders(<SlaIndicator dueAt={past} label="1st" />);
    expect(getByText(/1st breached/i)).toBeInTheDocument();
  });
});

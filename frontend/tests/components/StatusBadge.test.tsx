import { describe, it, expect } from 'vitest';
import { renderWithProviders } from '../helpers/render';
import { PriorityBadge, StatusBadge, SentimentBadge } from '@/components/common/StatusBadge';

describe('badges', () => {
  it('StatusBadge renders the label with underscores replaced', () => {
    const { getByText } = renderWithProviders(<StatusBadge status="WAITING_CUSTOMER" />);
    expect(getByText('WAITING CUSTOMER')).toBeInTheDocument();
  });

  it('PriorityBadge renders the priority verbatim', () => {
    const { getByText } = renderWithProviders(<PriorityBadge priority="CRITICAL" />);
    expect(getByText('CRITICAL')).toBeInTheDocument();
  });

  it('SentimentBadge renders the sentiment', () => {
    const { getByText } = renderWithProviders(<SentimentBadge sentiment="NEGATIVE" />);
    expect(getByText('NEGATIVE')).toBeInTheDocument();
  });
});

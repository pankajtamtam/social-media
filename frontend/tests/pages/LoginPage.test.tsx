import { describe, it, expect } from 'vitest';
import { renderWithProviders } from '../helpers/render';
import { LoginPage } from '@/pages/auth/LoginPage';

describe('LoginPage', () => {
  it('renders the form with email + password inputs and a submit button', () => {
    const { getByLabelText, getByRole } = renderWithProviders(<LoginPage />);
    expect(getByLabelText('Email')).toBeInTheDocument();
    expect(getByLabelText('Password')).toBeInTheDocument();
    expect(getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });
});

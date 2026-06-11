import { describe, it, expect, beforeEach } from 'vitest';
import { Route, Routes } from 'react-router-dom';
import { renderWithProviders } from '../helpers/render';
import { RequirePermission } from '@/routes/RequirePermission';
import { useAuthStore } from '@/store/auth';

function harness(route: string) {
  return renderWithProviders(
    <Routes>
      <Route element={<RequirePermission permissions={['case:read']} />}>
        <Route path="/case" element={<div>SECRET</div>} />
      </Route>
      <Route path="/case" element={<div>UNREACHABLE</div>} />
    </Routes>,
    { route },
  );
}

describe('RequirePermission', () => {
  beforeEach(() => { useAuthStore.setState({ user: null, accessToken: null, initialised: true }); });

  it('blocks unauthorised users', () => {
    const { queryByText } = harness('/case');
    expect(queryByText('SECRET')).not.toBeInTheDocument();
  });

  it('lets authorised users through', () => {
    useAuthStore.setState({
      user: { id: '1', email: 'a@b', firstName: 'A', lastName: 'B', status: 'ACTIVE',
              roles: ['AGENT'], permissions: ['case:read'],
              avatarUrl: null, lastLoginAt: null, createdAt: '' },
    });
    const { getByText } = harness('/case');
    expect(getByText('SECRET')).toBeInTheDocument();
  });
});

import { Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { PrivateRoute } from './PrivateRoute';
import { RequirePermission } from './RequirePermission';

import { LoginPage }          from '@/pages/auth/LoginPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { DashboardPage }      from '@/pages/dashboard/DashboardPage';
import { InboxPage }          from '@/pages/inbox/InboxPage';
import { CaseDetailPage }     from '@/pages/case/CaseDetailPage';
import { AnalyticsPage }      from '@/pages/analytics/AnalyticsPage';
import { UsersPage }          from '@/pages/users/UsersPage';
import { RolesPage }          from '@/pages/roles/RolesPage';
import { TemplatesPage }      from '@/pages/templates/TemplatesPage';
import { SettingsPage }       from '@/pages/settings/SettingsPage';
import { ProfilePage }        from '@/pages/profile/ProfilePage';
import { NotFoundPage }       from '@/pages/NotFoundPage';

export function AppRouter() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login"           element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Private */}
      <Route element={<PrivateRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />

          <Route element={<RequirePermission permissions={['case:read']} />}>
            <Route path="/inbox"      element={<InboxPage />} />
            <Route path="/inbox/:id"  element={<CaseDetailPage />} />
          </Route>

          <Route element={<RequirePermission permissions={['analytics:read']} />}>
            <Route path="/analytics" element={<AnalyticsPage />} />
          </Route>

          <Route element={<RequirePermission permissions={['user:read']} />}>
            <Route path="/users" element={<UsersPage />} />
          </Route>

          <Route element={<RequirePermission permissions={['role:read']} />}>
            <Route path="/roles" element={<RolesPage />} />
          </Route>

          <Route element={<RequirePermission permissions={['template:read']} />}>
            <Route path="/templates" element={<TemplatesPage />} />
          </Route>

          <Route element={<RequirePermission permissions={['settings:read']} />}>
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          <Route path="/profile" element={<ProfilePage />} />
          <Route path="*"        element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}

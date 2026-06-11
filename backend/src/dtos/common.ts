/** User-safe projection of a user record (no passwordHash). */
export interface PublicUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  roles: string[];
  permissions: string[];
  avatarUrl: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

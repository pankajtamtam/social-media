import type { Request, Response } from 'express';
import { AuthService, PasswordResetService } from '../services';
import { asyncHandler } from '../utils/async-handler';
import { jsonSafe } from '../utils/serialize';
import { env } from '../config';
import { AppError } from '../errors';

function setRefreshCookie(res: Response, token: string, expiresAt: Date) {
  res.cookie(env.cookieName, token, {
    httpOnly: true,
    secure:   env.cookieSecure,
    sameSite: 'lax',
    path:     '/api/auth',
    expires:  expiresAt,
  });
}

function clearRefreshCookie(res: Response) {
  res.clearCookie(env.cookieName, { httpOnly: true, secure: env.cookieSecure, sameSite: 'lax', path: '/api/auth' });
}

export const AuthController = {
  login: asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body as { email: string; password: string };
    const result = await AuthService.login(email, password, req);
    setRefreshCookie(res, result.refreshToken, result.refreshExpiresAt);
    res.status(200).json({ accessToken: result.accessToken, user: result.user });
  }),

  refresh: asyncHandler(async (req: Request, res: Response) => {
    const token = req.cookies?.[env.cookieName] as string | undefined;
    if (!token) throw AppError.unauthorized('Missing refresh token');
    const result = await AuthService.refresh(token, req);
    setRefreshCookie(res, result.refreshToken, result.refreshExpiresAt);
    res.status(200).json({ accessToken: result.accessToken, user: result.user });
  }),

  logout: asyncHandler(async (req: Request, res: Response) => {
    const token = req.cookies?.[env.cookieName] as string | undefined;
    await AuthService.logout(token, req);
    clearRefreshCookie(res);
    res.status(204).end();
  }),

  me: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw AppError.unauthorized();
    res.json({
      id:          req.user.id.toString(),
      email:       req.user.email,
      roles:       req.user.roles,
      permissions: req.user.permissions,
    });
  }),

  changePassword: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw AppError.unauthorized();
    const { currentPassword, newPassword } = req.body as { currentPassword: string; newPassword: string };
    await AuthService.changePassword(req.user.id, currentPassword, newPassword, req);
    res.status(204).end();
  }),

  listSessions: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw AppError.unauthorized();
    const sessions = await AuthService.listSessions(req.user.id);
    res.json(jsonSafe(sessions.map((s) => ({ id: s.id, userAgent: s.userAgent, ipAddress: s.ipAddress, createdAt: s.createdAt, expiresAt: s.expiresAt }))));
  }),

  revokeSession: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw AppError.unauthorized();
    await AuthService.revokeSession(req.user.id, BigInt(String(req.params.id ?? '0')), req);
    res.status(204).end();
  }),

  /** Always 202 — even when the email is unknown — to prevent enumeration. */
  forgotPassword: asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.body as { email: string };
    await PasswordResetService.request(email, req);
    res.status(202).json({ message: 'If the email exists, a reset link has been sent.' });
  }),

  resetPassword: asyncHandler(async (req: Request, res: Response) => {
    const { token, newPassword } = req.body as { token: string; newPassword: string };
    await PasswordResetService.redeem(token, newPassword, req);
    res.status(200).json({ message: 'Password reset.' });
  }),
};

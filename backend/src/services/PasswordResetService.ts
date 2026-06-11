/**
 * Forgot-password / reset-password flow. Tokens are stored *hashed* in Redis
 * with a 15-minute TTL. Single-use — the key is deleted on first redemption.
 * The schema is untouched (no DB migration needed in Phase 7).
 *
 * Stored key shape: `pwreset:<sha256(token)>`  →  `<userId>`
 */
import type { Request } from 'express';
import { redis, env, logger } from '../config';
import { AppError } from '../errors';
import { UserRepository } from '../repositories';
import { hashPassword, isPasswordPolicyCompliant } from '../utils/password';
import { generateOpaqueToken, hashToken } from '../utils/crypto';
import { sendMail } from '../utils/mailer';
import { writeActivity, writeAudit } from '../middlewares/audit';

const TTL_SECONDS = 15 * 60;
const KEY = (h: string) => `pwreset:${h}`;

export const PasswordResetService = {
  /** Always succeed-on-API to prevent email enumeration. */
  async request(email: string, req: Request): Promise<void> {
    const user = await UserRepository.findByEmail(email);
    if (!user || user.status !== 'ACTIVE') {
      await writeActivity(req, 'password_reset.requested_unknown', false, { email });
      return;
    }

    const token = generateOpaqueToken();
    const tokenHash = hashToken(token);
    await redis.set(KEY(tokenHash), user.id.toString(), 'EX', TTL_SECONDS);

    const link = `${publicAppUrl()}/reset-password?token=${encodeURIComponent(token)}`;
    try {
      await sendMail({
        to: user.email,
        subject: 'Reset your ORM Platform password',
        text: `Hi ${user.firstName},\n\nReset your password using the link below. It expires in 15 minutes.\n\n${link}\n\nIf you didn't request this, you can ignore this email.\n`,
        html: `<p>Hi ${escapeHtml(user.firstName)},</p>
<p>Reset your password using the link below. It expires in 15 minutes.</p>
<p><a href="${link}">${link}</a></p>
<p>If you didn't request this, you can ignore this email.</p>`,
      });
    } catch (err) {
      logger.error({ err }, 'password reset email send failed');
      // Still return 202; do not leak send failure to the caller.
    }

    await writeActivity(req, 'password_reset.requested', true, undefined, user.id);
  },

  /** Redeem a reset token and set the new password. Single-use. */
  async redeem(token: string, newPassword: string, req: Request): Promise<void> {
    if (!isPasswordPolicyCompliant(newPassword)) {
      throw AppError.validation('Password does not meet complexity policy');
    }

    const tokenHash = hashToken(token);
    const userIdStr = await redis.get(KEY(tokenHash));
    if (!userIdStr) throw AppError.badRequest('Invalid or expired reset token');

    // Make redemption single-use
    await redis.del(KEY(tokenHash));

    const userId = BigInt(userIdStr);
    await UserRepository.setPassword(userId, await hashPassword(newPassword));
    await writeAudit(req, { action: 'password.reset_via_token', entityType: 'user', entityId: userId });
    await writeActivity(req, 'password_reset.completed', true, undefined, userId);
  },
};

function publicAppUrl(): string {
  // Best-effort: derive from the first allowed origin
  return env.corsOrigins[0]?.replace(/\/$/, '') ?? 'http://localhost:5173';
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]!));
}

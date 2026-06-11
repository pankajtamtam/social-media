import { signAccessToken, verifyAccessToken } from '../../src/utils/jwt';
import { AppError } from '../../src/errors';

describe('jwt', () => {
  it('round-trips a token with the expected claims', () => {
    const token = signAccessToken({
      sub: '42', email: 'a@b.test', roles: ['AGENT'], permissions: ['case:read'],
    });
    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe('42');
    expect(decoded.email).toBe('a@b.test');
    expect(decoded.roles).toEqual(['AGENT']);
    expect(decoded.permissions).toEqual(['case:read']);
    expect(typeof decoded.iat).toBe('number');
    expect(typeof decoded.exp).toBe('number');
  });

  it('throws AppError.unauthorized for a tampered token', () => {
    const token = signAccessToken({ sub: '1', email: 'x@y', roles: [], permissions: [] });
    const broken = token.slice(0, -1) + (token.at(-1) === 'a' ? 'b' : 'a');
    try {
      verifyAccessToken(broken);
      fail('expected verifyAccessToken to throw');
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).status).toBe(401);
    }
  });
});

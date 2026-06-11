import { hashPassword, verifyPassword, isPasswordPolicyCompliant } from '../../src/utils/password';

describe('password', () => {
  it('hashes and verifies correctly', async () => {
    const hash = await hashPassword('Sup3rSecret!Pass');
    expect(hash).not.toBe('Sup3rSecret!Pass');
    expect(await verifyPassword('Sup3rSecret!Pass', hash)).toBe(true);
    expect(await verifyPassword('wrong', hash)).toBe(false);
  });

  it.each([
    ['short',               false], // too short
    ['nouppercasebut!2222', false], // no uppercase
    ['NOLOWERCASEBUT!2222', false], // no lowercase
    ['NoDigitsButSymbols!!',false], // no digit
    ['NoSymbol12345Letters',false], // no symbol
    ['Compliant!2026Aa',    true],
  ])('isPasswordPolicyCompliant(%s) => %s', (pw, expected) => {
    expect(isPasswordPolicyCompliant(pw)).toBe(expected);
  });
});

import { decodeAuthToken } from './auth-token';

function tokenWithClaims(claims: object): string {
  const encode = (value: object) =>
    btoa(JSON.stringify(value))
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(claims)}.signature`;
}

describe('decodeAuthToken', () => {
  it('reads the role from an unexpired token', () => {
    const user = decodeAuthToken(
      tokenWithClaims({
        sub: '1',
        name: 'Playo Admin',
        email: 'admin@example.com',
        role: 'admin',
        exp: Math.floor(Date.now() / 1000) + 60,
      }),
    );

    expect(user?.role).toBe('admin');
    expect(user?.email).toBe('admin@example.com');
  });

  it('rejects expired tokens', () => {
    const user = decodeAuthToken(
      tokenWithClaims({
        sub: '2',
        name: 'Demo Player',
        email: 'demo@example.com',
        role: 'user',
        exp: Math.floor(Date.now() / 1000) - 1,
      }),
    );

    expect(user).toBeNull();
  });
});

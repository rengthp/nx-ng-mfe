export type UserRole = 'admin' | 'user';

export interface AuthUser {
  id: string | number;
  name: string;
  email: string;
  role: UserRole;
}

const TOKEN_STORAGE_KEY = 'playo.auth.token';

export function decodeAuthToken(token: string): AuthUser | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) {
      return null;
    }

    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const claims = JSON.parse(atob(paddedBase64)) as {
      sub?: unknown;
      name?: unknown;
      email?: unknown;
      role?: unknown;
      exp?: unknown;
    };

    if (
      typeof claims.sub !== 'string' ||
      typeof claims.name !== 'string' ||
      typeof claims.email !== 'string' ||
      (claims.role !== 'admin' && claims.role !== 'user') ||
      typeof claims.exp !== 'number' ||
      claims.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return {
      id: claims.sub,
      name: claims.name,
      email: claims.email,
      role: claims.role,
    };
  } catch {
    return null;
  }
}

export function readStoredToken(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  return (
    window.localStorage.getItem(TOKEN_STORAGE_KEY) ??
    window.sessionStorage.getItem(TOKEN_STORAGE_KEY)
  );
}

export function storeToken(token: string, rememberMe: boolean): void {
  if (typeof window === 'undefined') {
    return;
  }
  clearStoredToken();
  const storage = rememberMe ? window.localStorage : window.sessionStorage;
  storage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearStoredToken(): void {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
}

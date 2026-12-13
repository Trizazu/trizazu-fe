export const ACCESS_COOKIE = 'trz_access';
export const REFRESH_COOKIE = 'trz_refresh';
export const SWITCH_COOKIE = 'trz_switch';

export const API_REFRESH_COOKIE = 'refreshToken';
export const API_SWITCH_COOKIE = 'switchRefreshToken';

export function getSessionCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: maxAgeSeconds,
  };
}

export const ACCESS_MAX_AGE = 60 * 60; // cookie can outlive JWT; BFF refreshes on 401
export const REFRESH_MAX_AGE = 7 * 24 * 60 * 60;

/**
 * Tokens never live in browser JavaScript.
 * Access and refresh tokens stay in HttpOnly cookies owned by the Next.js BFF.
 * This module remains so older imports do not reintroduce client-side token storage.
 */
export const tokenStore = {
  get(): string | null {
    return null;
  },
  set(_token: string | null): void {
    // Intentionally empty. Tokens are not stored on the client.
  },
  clear(): void {
    // Intentionally empty. Logout clears HttpOnly cookies on the BFF.
  },
};

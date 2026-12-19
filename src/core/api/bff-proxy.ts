import { NextRequest, NextResponse } from 'next/server';
import {
  ACCESS_COOKIE,
  ACCESS_MAX_AGE,
  API_REFRESH_COOKIE,
  API_SWITCH_COOKIE,
  getSessionCookieOptions,
  REFRESH_COOKIE,
  REFRESH_MAX_AGE,
  SWITCH_COOKIE,
} from './session-cookies';

interface TokenBag {
  accessToken?: string;
  refreshToken?: string;
  switchRefreshToken?: string;
  clearSwitch?: boolean;
  clearAll?: boolean;
}

function apiBase() {
  return (process.env.API_URL || 'http://localhost:4001/api/v1').replace(/\/$/, '');
}

function readSetCookie(headers: Headers, name: string): string | undefined {
  const cookies =
    typeof headers.getSetCookie === 'function'
      ? headers.getSetCookie()
      : (headers.get('set-cookie') ? [headers.get('set-cookie') as string] : []);
  for (const raw of cookies) {
    const pair = raw.split(';')[0] ?? '';
    const eq = pair.indexOf('=');
    if (eq === -1) continue;
    if (pair.slice(0, eq).trim() === name) {
      return decodeURIComponent(pair.slice(eq + 1));
    }
  }
  return undefined;
}

function applyCookies(response: NextResponse, tokens: TokenBag) {
  if (tokens.clearAll) {
    response.cookies.set(ACCESS_COOKIE, '', { ...getSessionCookieOptions(0), maxAge: 0 });
    response.cookies.set(REFRESH_COOKIE, '', { ...getSessionCookieOptions(0), maxAge: 0 });
    response.cookies.set(SWITCH_COOKIE, '', { ...getSessionCookieOptions(0), maxAge: 0 });
    return;
  }
  if (tokens.accessToken) {
    response.cookies.set(ACCESS_COOKIE, tokens.accessToken, getSessionCookieOptions(ACCESS_MAX_AGE));
  }
  if (tokens.refreshToken) {
    response.cookies.set(REFRESH_COOKIE, tokens.refreshToken, getSessionCookieOptions(REFRESH_MAX_AGE));
  }
  if (tokens.switchRefreshToken) {
    response.cookies.set(
      SWITCH_COOKIE,
      tokens.switchRefreshToken,
      getSessionCookieOptions(REFRESH_MAX_AGE),
    );
  }
  if (tokens.clearSwitch) {
    response.cookies.set(SWITCH_COOKIE, '', { ...getSessionCookieOptions(0), maxAge: 0 });
  }
}

function stripSecrets(payload: unknown) {
  if (!payload || typeof payload !== 'object') return payload;
  const body = payload as { data?: Record<string, unknown> };
  if (body.data && typeof body.data === 'object') {
    delete body.data.accessToken;
    delete body.data.refreshToken;
  }
  return body;
}

async function nestFetch(
  path: string,
  init: {
    method: string;
    body?: BodyInit;
    contentType?: string;
    accept?: string;
    accessToken?: string;
    refreshToken?: string;
    switchRefreshToken?: string;
    search?: string;
  },
) {
  const headers: Record<string, string> = {
    Accept: init.accept ?? 'application/json',
  };
  if (init.body) headers['Content-Type'] = init.contentType ?? 'application/json';
  if (init.accessToken) headers.Authorization = `Bearer ${init.accessToken}`;

  const cookieParts: string[] = [];
  if (init.refreshToken) cookieParts.push(`${API_REFRESH_COOKIE}=${init.refreshToken}`);
  if (init.switchRefreshToken) {
    cookieParts.push(`${API_SWITCH_COOKIE}=${init.switchRefreshToken}`);
  }
  if (cookieParts.length) headers.Cookie = cookieParts.join('; ');

  return fetch(`${apiBase()}${path}${init.search ?? ''}`, {
    method: init.method,
    headers,
    body: init.body,
    cache: 'no-store',
  });
}

async function parseJson(res: Response) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { success: false, message: text };
  }
}

async function rotateSession(refreshToken?: string, switchRefreshToken?: string) {
  const res = await nestFetch('/auth/refresh', {
    method: 'POST',
    refreshToken,
    switchRefreshToken,
  });
  const payload = await parseJson(res);
  if (!res.ok) {
    return { ok: false as const, status: res.status, payload };
  }
  const accessToken = payload?.data?.accessToken as string | undefined;
  const nextRefresh = readSetCookie(res.headers, API_REFRESH_COOKIE);
  const nextSwitch = readSetCookie(res.headers, API_SWITCH_COOKIE);
  return {
    ok: true as const,
    accessToken,
    refreshToken: nextRefresh,
    switchRefreshToken: nextSwitch,
    impersonating: Boolean(switchRefreshToken),
  };
}

export async function proxyToApi(req: NextRequest, pathParts: string[]) {
  const path = `/${pathParts.join('/')}`;
  const method = req.method.toUpperCase();
  const search = req.nextUrl.search;
  const hasBody = !['GET', 'HEAD'].includes(method);
  const requestType = req.headers.get('content-type') ?? '';
  const multipart = requestType.toLowerCase().includes('multipart/form-data');
  const body = hasBody ? (multipart ? await req.arrayBuffer() : await req.text()) : undefined;
  const contentType = hasBody ? (multipart ? requestType : 'application/json') : undefined;
  const accept = req.headers.get('accept') ?? 'application/json';

  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
  const switchRefreshToken = req.cookies.get(SWITCH_COOKIE)?.value;
  let accessToken = req.cookies.get(ACCESS_COOKIE)?.value;
  const tokens: TokenBag = {};

  const isLogin = path === '/auth/login';
  const isRefresh = path === '/auth/refresh';
  const isLogout = path === '/auth/logout';

  if (isLogout) {
    const nestRes = await nestFetch('/auth/logout', {
      method: 'POST',
      refreshToken,
      switchRefreshToken,
    });
    const payload = await parseJson(nestRes);
    const response = NextResponse.json(payload ?? { success: true, data: { loggedOut: true } }, {
      status: nestRes.ok ? 200 : nestRes.status,
    });
    applyCookies(response, { clearAll: true });
    return response;
  }

  if (isRefresh) {
    const rotated = await rotateSession(refreshToken, switchRefreshToken);
    const response = NextResponse.json(
      rotated.ok ? { success: true, data: { refreshed: true } } : rotated.payload,
      { status: rotated.ok ? 200 : rotated.status },
    );
    if (rotated.ok && rotated.accessToken) {
      applyCookies(response, {
        accessToken: rotated.accessToken,
        refreshToken: rotated.refreshToken,
        switchRefreshToken: rotated.switchRefreshToken,
        clearSwitch: !rotated.impersonating,
      });
    } else if (!rotated.ok) {
      applyCookies(response, { clearAll: true });
    }
    return response;
  }

  if (!isLogin && !accessToken && (refreshToken || switchRefreshToken)) {
    const rotated = await rotateSession(refreshToken, switchRefreshToken);
    if (rotated.ok && rotated.accessToken) {
      accessToken = rotated.accessToken;
      tokens.accessToken = rotated.accessToken;
      tokens.refreshToken = rotated.refreshToken;
      tokens.switchRefreshToken = rotated.switchRefreshToken;
      tokens.clearSwitch = !rotated.impersonating;
    }
  }

  let nestRes = await nestFetch(path, {
    method,
    body,
    contentType,
    accept,
    search,
    accessToken: isLogin ? undefined : accessToken,
  });

  if (
    nestRes.status === 401 &&
    !isLogin &&
    (refreshToken || switchRefreshToken)
  ) {
    const rotated = await rotateSession(
      tokens.refreshToken || refreshToken,
      tokens.switchRefreshToken || switchRefreshToken,
    );
    if (rotated.ok && rotated.accessToken) {
      accessToken = rotated.accessToken;
      tokens.accessToken = rotated.accessToken;
      tokens.refreshToken = rotated.refreshToken;
      tokens.switchRefreshToken = rotated.switchRefreshToken;
      tokens.clearSwitch = !rotated.impersonating;
      nestRes = await nestFetch(path, {
        method,
        body,
        contentType,
        accept,
        search,
        accessToken,
      });
    } else {
      tokens.clearAll = true;
    }
  }

  const responseType = nestRes.headers.get('content-type') ?? '';
  if (!responseType.includes('application/json')) {
    const file = await nestRes.arrayBuffer();
    const headers = new Headers();
    headers.set('Content-Type', responseType || 'application/octet-stream');
    const disposition = nestRes.headers.get('content-disposition');
    if (disposition) headers.set('Content-Disposition', disposition);
    const response = new NextResponse(file, { status: nestRes.status, headers });
    applyCookies(response, tokens);
    return response;
  }

  const payload = await parseJson(nestRes);
  const data = payload?.data;

  if (isLogin && nestRes.ok) {
    tokens.accessToken = data?.accessToken;
    tokens.refreshToken = readSetCookie(nestRes.headers, API_REFRESH_COOKIE);
    tokens.clearSwitch = true;
  }

  if (path === '/auth/switch-account' && nestRes.ok) {
    tokens.accessToken = data?.accessToken;
    tokens.switchRefreshToken = readSetCookie(nestRes.headers, API_SWITCH_COOKIE);
  }

  if (path === '/auth/switch-back' && nestRes.ok) {
    tokens.accessToken = data?.accessToken;
    tokens.refreshToken = readSetCookie(nestRes.headers, API_REFRESH_COOKIE);
    tokens.clearSwitch = true;
  }

  const response = NextResponse.json(stripSecrets(payload), { status: nestRes.status });
  applyCookies(response, tokens);
  return response;
}

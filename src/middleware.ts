import { NextRequest, NextResponse } from 'next/server';
import { REFRESH_COOKIE, SWITCH_COOKIE } from '@/core/api/session-cookies';

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (
    pathname.startsWith('/api/bff') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/pay/') ||
    pathname.startsWith('/receipt/') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next();
  }

  const hasSession = Boolean(
    req.cookies.get(REFRESH_COOKIE)?.value || req.cookies.get(SWITCH_COOKIE)?.value,
  );

  if (pathname === '/') {
    return NextResponse.redirect(new URL(hasSession ? '/dashboard' : '/login', req.url));
  }

  if (!hasSession && pathname !== '/login') {
    return NextResponse.redirect(new URL('/login', req.url));
  }

  if (hasSession && pathname === '/login') {
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};

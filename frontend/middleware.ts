import { NextRequest, NextResponse } from 'next/server';

const AUTH_COOKIE = 'vf_token';

/**
 * Penjaga halaman: tanpa cookie sesi, pengguna diarahkan ke /login.
 * Ini hanya lapisan kenyamanan UI — verifikasi token & hak akses yang sebenarnya
 * dilakukan oleh backend NestJS pada setiap request API.
 */
export function middleware(req: NextRequest) {
  const hasSession = Boolean(req.cookies.get(AUTH_COOKIE)?.value);
  const isLogin = req.nextUrl.pathname === '/login';

  if (!hasSession && !isLogin) {
    return NextResponse.redirect(new URL('/login', req.url));
  }
  if (hasSession && isLogin) {
    return NextResponse.redirect(new URL('/', req.url));
  }
  return NextResponse.next();
}

export const config = {
  // Lewati aset statis & proxy API.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};

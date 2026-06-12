import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifySessionToken } from './lib/auth';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Paths that should not require authentication
  const isAuthPage = pathname.startsWith('/login') || pathname.startsWith('/api/login');
  
  // Exclude static assets & internal NextJS files
  const isStaticAsset = 
    pathname.startsWith('/_next') || 
    pathname.includes('.') || 
    pathname.startsWith('/favicon.ico');

  if (isAuthPage || isStaticAsset) {
    return NextResponse.next();
  }

  // Check session token
  const token = request.cookies.get('admin_token')?.value;
  const isAuthenticated = await verifySessionToken(token);

  if (!isAuthenticated) {
    // Redirect unauthenticated requests to login page
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  // Proceed if verified
  return NextResponse.next();
}

// Limit middleware trigger coverage to avoid performance hit on assets
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes, except login API)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api/login|_next/static|_next/image|favicon.ico).*)',
  ],
};

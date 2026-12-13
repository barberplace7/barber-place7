import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';
import { MAINTENANCE_MODE, MAINTENANCE_RESPONSE } from '@/lib/maintenance';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Kasir/admin APIs: only intercepted during maintenance, so already-open
  // tabs cannot read or write data. Otherwise pass through untouched.
  if (pathname.startsWith('/api/')) {
    if (MAINTENANCE_MODE) {
      return NextResponse.json(MAINTENANCE_RESPONSE, { status: 503 });
    }
    return NextResponse.next();
  }
  
  // Protected routes
  const protectedRoutes = ['/admin', '/kasir'];
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));
  
  if (!isProtectedRoute) {
    return NextResponse.next();
  }

  // Maintenance: send everyone (including existing sessions) back to login
  if (MAINTENANCE_MODE) {
    const response = NextResponse.redirect(new URL('/login', request.url));
    response.cookies.delete('session');
    return response;
  }
  
  // Get session cookie
  const sessionCookie = request.cookies.get('session');
  
  if (!sessionCookie) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  
  try {
    // Verify JWT token with jose
    const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
    const { payload } = await jwtVerify(sessionCookie.value, secret);
    
    // Check route permissions
    if (pathname.startsWith('/admin') && payload.role !== 'ADMIN') {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    
    if (pathname.startsWith('/kasir') && payload.role !== 'KASIR') {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    
    return NextResponse.next();
  } catch (error) {
    // Invalid token - redirect to login
    const response = NextResponse.redirect(new URL('/login', request.url));
    response.cookies.delete('session');
    return response;
  }
}

export const config = {
  matcher: ['/admin/:path*', '/kasir/:path*', '/api/kasir/:path*', '/api/admin/:path*']
};
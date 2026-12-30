import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Optimistic Next.js 16 route guard checking only for the session cookie on protected routes.
 * Full session verification happens in Server Components and Route Handlers; auth routes (`/login`, `/register`)
 * are excluded here to avoid redirect loops on stale cookies.
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const loginUrl = new URL("/login", request.url);
    const callbackUrl = `${request.nextUrl.pathname}${request.nextUrl.search}`;
    loginUrl.searchParams.set("callbackUrl", callbackUrl);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/medications/:path*",
    "/therapies/:path*",
    "/settings/:path*",
  ],
};

/**
 * Runs before every page request. A quick, optimistic check: no valid session
 * cookie → go to /login. The real permission checks happen in src/lib/auth.ts.
 */
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session-token";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // API routes check their own auth (the cron route uses CRON_SECRET).
  if (pathname.startsWith("/api/")) return NextResponse.next();
  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
  const onLogin = pathname === "/login";

  if (!session && !onLogin) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (session && onLogin) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Skip static files, images, and metadata routes.
  matcher: ["/((?!_next/static|_next/image|icon.svg|robots.txt|sitemap.xml|opengraph-image).*)"],
};

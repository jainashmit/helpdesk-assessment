import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { auth0 } from "@/lib/auth0";

export async function proxy(request: NextRequest) {
  const authResponse = await auth0.middleware(request);
  const { pathname, search } = request.nextUrl;

  // Auth0 v4 mounts /auth/login, /auth/callback, and /auth/logout here.
  if (pathname.startsWith("/auth")) {
    return authResponse;
  }

  // The landing page is intentionally public so it can show a Login button.
  // APIs return JSON 401 responses from their own requireUser() checks.
  if (pathname === "/" || pathname.startsWith("/api/")) {
    return authResponse;
  }

  const session = await auth0.getSession(request);

  if (!session) {
    const loginUrl = new URL("/auth/login", request.url);
    loginUrl.searchParams.set("returnTo", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  return authResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};

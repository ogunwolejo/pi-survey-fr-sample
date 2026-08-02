/**
 * Pi Surveying Portal — Next.js route middleware
 * Protects (portal) routes. Auth token is stored in localStorage so we
 * can only check a lightweight cookie set by the frontend after sign-in.
 * Real JWT verification happens on the backend per-request.
 */
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PORTAL_PREFIXES = [
  "/quotes",
  "/orders",
  "/jobs",
  "/contacts",
  "/payments",
  "/shipping",
  "/settings",
];

const PUBLIC_PREFIXES = [
  "/signin",
  "/create-account",
  "/setup",
  "/magic-link",
  "/request-quote",
  "/order",
  "/quote/",
  "/client-portal",
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/public")
  ) {
    return NextResponse.next();
  }

  if (PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  const isPortal = PORTAL_PREFIXES.some((p) => pathname.startsWith(p));
  if (isPortal) {
    const authCookie = request.cookies.get("pi_auth")?.value;
    if (!authCookie) {
      const signin = new URL("/signin", request.url);
      signin.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(signin);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

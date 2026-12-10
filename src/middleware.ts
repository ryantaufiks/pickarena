import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/features/auth/token";

const PUBLIC_URL = (() => {
  try {
    return process.env.APP_URL ? new URL(process.env.APP_URL) : null;
  } catch {
    return null;
  }
})();

const PROTECTED_PREFIXES = ["/bookings", "/admin", "/pay", "/account"];

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (!PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return NextResponse.next();
  }
  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (session) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = `?${new URLSearchParams({ next: pathname + search })}`;
  // Behind Cloudflare Tunnel the server only sees http://localhost. When the request came in on the
  // public hostname, redirect there (scheme included) — never to an arbitrary client-supplied Host.
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (PUBLIC_URL && host === PUBLIC_URL.host) {
    url.protocol = PUBLIC_URL.protocol;
    url.host = PUBLIC_URL.host;
    url.port = PUBLIC_URL.port;
  }
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|media|_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|icons).*)"],
};

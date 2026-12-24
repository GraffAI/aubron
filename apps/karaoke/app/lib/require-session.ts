import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { isAuthEnabled, SESSION_COOKIE, verifySessionValue } from "./auth";

/**
 * The passcode check, made where the library is read. The middleware checks
 * too, but Next.js says middleware is not an authorization boundary and no
 * longer treats ways around it as vulnerabilities, so every API route and
 * every page that reads the library calls one of these first.
 */

/** For API routes: the 401 to return, or null when the request may go on. */
export async function denyWithoutSession(request: NextRequest): Promise<NextResponse | null> {
  if (!isAuthEnabled()) return null;
  if (await verifySessionValue(request.cookies.get(SESSION_COOKIE)?.value)) return null;
  return NextResponse.json({ error: "unauthorized" }, { status: 401 });
}

/** For pages: sends anyone without a session to the login page. */
export async function requirePageSession(): Promise<void> {
  if (!isAuthEnabled()) return;
  const jar = await cookies();
  if (!(await verifySessionValue(jar.get(SESSION_COOKIE)?.value))) redirect("/login");
}

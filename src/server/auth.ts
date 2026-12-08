import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import type { AccountRole, AuthUser } from "@/lib/types";
import { UserRepository } from "@/server/db/repository";
export { hashPassword, verifyPassword } from "./password";

export const SESSION_COOKIE_NAME = "cocokin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

interface SessionPayload {
  uid: string;
  role: AccountRole;
  exp: number;
}

function getAuthSecret(): string {
  return process.env.COCOKIN_AUTH_SECRET || "cocokin-dev-secret-change-in-prod-2026";
}

function signPayload(encoded: string): string {
  return createHmac("sha256", getAuthSecret()).update(encoded).digest("base64url");
}

export function createSessionToken(user: { id: string; role: AccountRole }): string {
  const payload: SessionPayload = {
    uid: user.id,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expectedSig = signPayload(encoded);

  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf-8")) as SessionPayload;
    if (!parsed.uid || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<AuthUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;
    const payload = verifySessionToken(token);
    if (!payload) return null;
    return UserRepository.getById(payload.uid);
  } catch {
    return null;
  }
}

function isHttpsRequest(req?: NextRequest): boolean {
  if (req) {
    const proto = req.headers.get("x-forwarded-proto");
    return proto === "https" || req.nextUrl.protocol === "https:";
  }
  return Boolean(process.env.VERCEL);
}

export function setSessionCookie(res: NextResponse, user: { id: string; role: AccountRole }, req?: NextRequest) {
  const token = createSessionToken(user);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(req),
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(res: NextResponse, req?: NextRequest) {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(req),
    path: "/",
    maxAge: 0,
  });
}

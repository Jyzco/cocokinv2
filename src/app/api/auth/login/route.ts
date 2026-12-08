import { NextRequest, NextResponse } from "next/server";
import type { AccountRole } from "@/lib/types";
import { setSessionCookie, verifyPassword } from "@/server/auth";
import { UserRepository } from "@/server/db/repository";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (body.demoRole && ["user", "owner", "admin"].includes(body.demoRole)) {
      const demoUser = UserRepository.getByDemoRole(body.demoRole as AccountRole);
      if (!demoUser) {
        return NextResponse.json({ success: false, error: "Akun demo tidak ditemukan" }, { status: 404 });
      }
      const res = NextResponse.json({ success: true, data: demoUser });
      setSessionCookie(res, demoUser, req);
      return res;
    }

    const email = typeof body.email === "string" ? body.email.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Email dan kata sandi wajib diisi" },
        { status: 400 }
      );
    }

    const userWithHash = UserRepository.getByEmailWithHash(email);
    if (!userWithHash || !verifyPassword(password, userWithHash.passwordHash)) {
      return NextResponse.json(
        { success: false, error: "Email atau kata sandi salah" },
        { status: 401 }
      );
    }

    const { passwordHash: _hash, ...user } = userWithHash;
    void _hash;
    const res = NextResponse.json({ success: true, data: user });
    setSessionCookie(res, user, req);
    return res;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import type { AccountRole } from "@/lib/types";
import { hashPassword, setSessionCookie } from "@/server/auth";
import { UserRepository } from "@/server/db/repository";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const requestedRole = body.role === "owner" ? "owner" : "user";

    if (name.length < 2) {
      return NextResponse.json({ success: false, error: "Nama minimal 2 karakter" }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ success: false, error: "Format email tidak valid" }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ success: false, error: "Kata sandi minimal 6 karakter" }, { status: 400 });
    }

    const existing = UserRepository.getByEmailWithHash(email);
    if (existing) {
      return NextResponse.json({ success: false, error: "Email sudah terdaftar" }, { status: 409 });
    }

    const user = UserRepository.createUser({
      id: `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      email,
      passwordHash: hashPassword(password),
      role: requestedRole as AccountRole,
      phone: typeof body.phone === "string" ? body.phone.trim() : undefined,
      businessName: typeof body.businessName === "string" ? body.businessName.trim() : undefined,
      ownerKtpNumber: typeof body.ownerKtpNumber === "string" ? body.ownerKtpNumber.trim() : undefined,
      bankAccount: typeof body.bankAccount === "string" ? body.bankAccount.trim() : undefined,
    });

    const res = NextResponse.json({ success: true, data: user }, { status: 201 });
    setSessionCookie(res, user, req);
    return res;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

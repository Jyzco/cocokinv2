import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/server/auth";
import { UserRepository } from "@/server/db/repository";

export const runtime = "nodejs";

export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json({ success: true, data: user });
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Harap masuk terlebih dahulu" }, { status: 401 });
    }

    const body = await req.json();
    const name = typeof body.name === "string" ? body.name.trim() : undefined;
    if (name !== undefined && name.length < 2) {
      return NextResponse.json({ success: false, error: "Nama minimal 2 karakter" }, { status: 400 });
    }

    const updated = UserRepository.updateProfile(user.id, {
      name,
      phone: typeof body.phone === "string" ? body.phone.trim() : undefined,
      bio: typeof body.bio === "string" ? body.bio.trim() : undefined,
      avatarUrl: typeof body.avatarUrl === "string" ? body.avatarUrl.trim() : undefined,
      currentLocation: typeof body.currentLocation === "string" ? body.currentLocation.trim() : undefined,
      businessName: typeof body.businessName === "string" ? body.businessName.trim() : undefined,
      ownerKtpNumber: typeof body.ownerKtpNumber === "string" ? body.ownerKtpNumber.trim() : undefined,
      bankAccount: typeof body.bankAccount === "string" ? body.bankAccount.trim() : undefined,
      staffId: typeof body.staffId === "string" ? body.staffId.trim() : undefined,
      department: typeof body.department === "string" ? body.department.trim() : undefined,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

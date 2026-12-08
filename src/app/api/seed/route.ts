import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/auth";
import { PlaceRepository } from "@/server/db/repository";

export const runtime = "nodejs";

export async function POST() {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Harap masuk sebagai Admin Kurator untuk mereset database" },
        { status: 401 }
      );
    }
    if (session.role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Reset database demo hanya diperbolehkan untuk Admin Kurator" },
        { status: 403 }
      );
    }

    PlaceRepository.seedInitialPlaces();
    return NextResponse.json({
      success: true,
      message: "Database SQL berhasil diinisialisasi ulang dengan data awal",
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

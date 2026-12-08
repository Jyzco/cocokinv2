import { NextResponse } from "next/server";
import { getDatabase, getDbRuntimeInfo } from "@/server/db";
import { PlaceRepository } from "@/server/db/repository";

export const runtime = "nodejs";

export async function GET() {
  try {
    PlaceRepository.ensureSeeded();
    const db = getDatabase();
    const row = db.prepare("SELECT COUNT(*) as count FROM places").get() as { count: number };
    const info = getDbRuntimeInfo();

    return NextResponse.json({
      success: true,
      dbStatus: "ok",
      mode: info.mode,
      placesCount: row.count,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Database error";
    return NextResponse.json({ success: false, dbStatus: "error", error: message }, { status: 500 });
  }
}

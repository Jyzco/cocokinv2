import { NextRequest, NextResponse } from "next/server";
import { PlaceRepository } from "@/server/db/repository";
import type { CrowdLevel } from "@/lib/types";

export const runtime = "nodejs";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const level = body.crowdLevel as CrowdLevel;

    if (!["low", "medium", "high"].includes(level)) {
      return NextResponse.json(
        { success: false, error: "Tingkat keramaian tidak valid (low, medium, high)" },
        { status: 400 }
      );
    }

    const updated = PlaceRepository.updateCrowd(id, level);
    if (!updated) {
      return NextResponse.json({ success: false, error: "Tempat tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

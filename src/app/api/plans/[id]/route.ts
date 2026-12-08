import { NextRequest, NextResponse } from "next/server";
import { PlanRepository } from "@/server/db/repository";

export const runtime = "nodejs";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();

    const patch: {
      date?: string;
      time?: string;
      guests?: number;
      status?: "scheduled" | "completed" | "cancelled";
      notes?: string;
    } = {};

    if (body.date !== undefined) patch.date = String(body.date);
    if (body.time !== undefined) patch.time = String(body.time);
    if (body.guests !== undefined) {
      const n = Number(body.guests);
      if (Number.isFinite(n)) patch.guests = Math.max(1, Math.min(20, Math.round(n)));
    }
    if (body.status === "scheduled" || body.status === "completed" || body.status === "cancelled") {
      patch.status = body.status;
    }
    if (body.notes !== undefined) patch.notes = String(body.notes);

    const ok = PlanRepository.updatePlan(id, patch);

    if (!ok) {
      return NextResponse.json({ success: false, error: "Gagal memperbarui rencana kunjungan" }, { status: 400 });
    }

    return NextResponse.json({ success: true, message: "Rencana berhasil diperbarui" });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    PlanRepository.deletePlan(id);
    return NextResponse.json({ success: true, message: "Rencana berhasil dihapus" });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

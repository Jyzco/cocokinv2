import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/server/auth";
import { PlanRepository } from "@/server/db/repository";

export const runtime = "nodejs";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSessionUser();
    const requesterId = session?.id || "default_user";
    const isAdmin = session?.role === "admin";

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

    const res = PlanRepository.updatePlan(id, patch, requesterId, isAdmin);
    if (res.forbidden) {
      return NextResponse.json(
        { success: false, error: "Tidak punya izin mengubah rencana kunjungan ini" },
        { status: 403 }
      );
    }
    if (!res.updated) {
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
    const session = await getSessionUser();
    const requesterId = session?.id || "default_user";
    const isAdmin = session?.role === "admin";

    const { id } = await params;
    const res = PlanRepository.deletePlan(id, requesterId, isAdmin);
    if (res.forbidden) {
      return NextResponse.json(
        { success: false, error: "Tidak punya izin menghapus rencana kunjungan ini" },
        { status: 403 }
      );
    }
    if (!res.deleted) {
      return NextResponse.json({ success: false, error: "Rencana kunjungan tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: "Rencana berhasil dihapus" });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

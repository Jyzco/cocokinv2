import { NextRequest, NextResponse } from "next/server";
import type { PlaceUpdateInput } from "@/lib/types";
import { getSessionUser } from "@/server/auth";
import { PlaceRepository } from "@/server/db/repository";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const place = PlaceRepository.getPlaceById(id);
    if (!place) {
      return NextResponse.json({ success: false, error: "Tempat tidak ditemukan" }, { status: 404 });
    }
    const stats = PlaceRepository.getPlaceStats(id);

    return NextResponse.json({ success: true, data: place, stats });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Harap masuk sebagai Pemilik atau Admin untuk mengubah tempat" },
        { status: 401 }
      );
    }
    if (session.role !== "owner" && session.role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Hanya akun Pemilik Tempat atau Admin yang dapat mengubah data tempat" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = (await req.json()) as PlaceUpdateInput;

    if (body.name !== undefined && !String(body.name).trim()) {
      return NextResponse.json({ success: false, error: "Nama tempat tidak boleh kosong" }, { status: 400 });
    }
    if (body.priceMin !== undefined && body.priceMax !== undefined && body.priceMin > body.priceMax) {
      return NextResponse.json(
        { success: false, error: "Harga minimum tidak boleh lebih besar dari harga maksimum" },
        { status: 400 }
      );
    }

    const updated = PlaceRepository.updatePlace(id, {
      ...body,
      name: body.name !== undefined ? String(body.name).trim() : undefined,
      description: body.description !== undefined ? String(body.description).trim() : undefined,
      address: body.address !== undefined ? String(body.address).trim() : undefined,
    });

    if (!updated) {
      return NextResponse.json({ success: false, error: "Tempat tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Harap masuk sebagai Pemilik atau Admin untuk menghapus tempat" },
        { status: 401 }
      );
    }
    if (session.role !== "owner" && session.role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Hanya akun Pemilik Tempat atau Admin yang dapat menghapus tempat" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const existing = PlaceRepository.getPlaceById(id);
    if (!existing) {
      return NextResponse.json({ success: false, error: "Tempat tidak ditemukan" }, { status: 404 });
    }

    const result = PlaceRepository.deletePlace(id);
    if (result.restricted) {
      return NextResponse.json(
        {
          success: false,
          error: "Tempat tidak dapat dihapus karena masih memiliki rencana kunjungan aktif (ON DELETE RESTRICT).",
        },
        { status: 409 }
      );
    }
    return NextResponse.json({ success: true, message: "Tempat berhasil dihapus" });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

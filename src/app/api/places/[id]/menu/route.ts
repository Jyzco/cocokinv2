import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/server/auth";
import { PlaceRepository } from "@/server/db/repository";
import type { MenuItem } from "@/lib/types";

export const runtime = "nodejs";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Harap masuk sebagai Pemilik atau Admin untuk mengubah menu" },
        { status: 401 }
      );
    }
    if (session.role !== "owner" && session.role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Hanya akun Pemilik Tempat atau Admin yang dapat memperbarui menu" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await req.json();
    const rawMenu = body.menu as MenuItem[];

    if (!Array.isArray(rawMenu)) {
      return NextResponse.json(
        { success: false, error: "Format menu harus berupa array" },
        { status: 400 }
      );
    }

    const sanitized: MenuItem[] = [];
    for (const item of rawMenu) {
      const name = typeof item?.name === "string" ? item.name.trim() : "";
      const price = Number(item?.price);
      if (!name || !Number.isFinite(price) || price < 0) {
        return NextResponse.json(
          { success: false, error: "Setiap item menu harus punya nama dan harga >= 0" },
          { status: 400 }
        );
      }
      sanitized.push({
        name,
        price: Math.round(price),
        group: typeof item.group === "string" && item.group.trim() ? item.group.trim() : "Menu",
      });
    }

    const updated = PlaceRepository.updateMenu(id, sanitized);
    if (!updated) {
      return NextResponse.json({ success: false, error: "Tempat tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

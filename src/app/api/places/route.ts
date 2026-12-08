import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/server/auth";
import { PlaceRepository, UserRepository } from "@/server/db/repository";
import type { Category, VerificationStatus } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = (searchParams.get("category") as Category) || undefined;
    const verification = (searchParams.get("verification") as VerificationStatus) || undefined;
    const search = searchParams.get("search") || undefined;
    const all = searchParams.get("all") === "true";

    // If 'all' is true, return all verification statuses (for admin); otherwise default to verified or requested status
    const filterVerification = all ? undefined : verification;

    const places = PlaceRepository.getAllPlaces({
      category,
      verification: filterVerification,
      search,
    });

    return NextResponse.json({ success: true, count: places.length, data: places });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Harap masuk sebagai Pemilik atau Admin untuk mendaftarkan tempat" },
        { status: 401 }
      );
    }
    if (session.role !== "owner" && session.role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Hanya akun Pemilik Tempat atau Admin yang dapat mendaftarkan tempat" },
        { status: 403 }
      );
    }

    const body = await req.json();
    if (!body.name || !body.category || !body.coords) {
      return NextResponse.json(
        { success: false, error: "Data tempat tidak lengkap (nama, kategori, koordinat wajib diisi)" },
        { status: 400 }
      );
    }

    const priceMin = Math.max(0, Number(body.priceMin ?? 0));
    const priceMax = Math.max(priceMin, Number(body.priceMax ?? 0));

    const newPlace = PlaceRepository.createPlace({
      id: body.id || `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: String(body.name).trim(),
      category: body.category,
      description: String(body.description || "").trim(),
      address: String(body.address || "").trim(),
      area: body.area || "Jakarta Selatan",
      coords: body.coords,
      priceMin,
      priceMax,
      atmospheres: body.atmospheres || [],
      facilities: body.facilities || [],
      activities: body.activities || [],
      crowdLevel: body.crowdLevel || "low",
      openHours: body.openHours || { open: "08:00", close: "22:00" },
      images: body.images || [],
      videoUrl: body.videoUrl,
      menu: body.menu || [],
      ownerAccountId: session.role === "owner" ? session.id : UserRepository.getDefaultOwnerId(),
      ownerName: body.ownerName || session.name,
    });

    return NextResponse.json({ success: true, data: newPlace }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

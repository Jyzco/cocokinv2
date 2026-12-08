import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/server/auth";
import { ReviewRepository } from "@/server/db/repository";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const reviews = ReviewRepository.getByPlaceId(id);
    return NextResponse.json({ success: true, count: reviews.length, data: reviews });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const rating = Number(body.rating);
    const comment = typeof body.comment === "string" ? body.comment.trim() : "";
    const visitType = typeof body.visitType === "string" ? body.visitType.trim() : undefined;

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ success: false, error: "Rating harus berupa angka 1 sampai 5" }, { status: 400 });
    }
    if (comment.length < 3) {
      return NextResponse.json({ success: false, error: "Ulasan minimal 3 karakter" }, { status: 400 });
    }

    const session = await getSessionUser();
    const userId = session?.id ?? "guest";
    const userName = session?.name ?? (typeof body.userName === "string" && body.userName.trim() ? body.userName.trim() : "Pengunjung CocokIn");
    const userAvatar = session?.avatarUrl;

    const created = ReviewRepository.createReview({
      placeId: id,
      userId,
      userName,
      userAvatar,
      rating,
      comment,
      visitType,
    });

    if (!created) {
      return NextResponse.json({ success: false, error: "Tempat tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ success: false, error: "Harap masuk untuk menghapus ulasan" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    let reviewId = searchParams.get("reviewId");
    if (!reviewId) {
      try {
        const body = await req.json();
        reviewId = body.reviewId;
      } catch {
        reviewId = null;
      }
    }

    if (!reviewId) {
      return NextResponse.json({ success: false, error: "reviewId wajib diisi" }, { status: 400 });
    }

    const res = ReviewRepository.deleteReview(reviewId, session.id, session.role === "admin");
    if (res.forbidden) {
      return NextResponse.json({ success: false, error: "Tidak punya izin menghapus ulasan ini" }, { status: 403 });
    }
    if (!res.deleted) {
      return NextResponse.json({ success: false, error: "Ulasan tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: { place: res.place } });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/server/auth";
import { PlanRepository } from "@/server/db/repository";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const session = await getSessionUser();
    const { searchParams } = new URL(req.url);
    const userId = session?.id || searchParams.get("userId") || "default_user";
    const plans = PlanRepository.getPlans(userId);

    return NextResponse.json({ success: true, count: plans.length, data: plans });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    const body = await req.json();
    const userId = session?.id || (body.userId as string) || "default_user";

    if (!body.placeId || !body.date || !body.time) {
      return NextResponse.json(
        { success: false, error: "placeId, date, dan time wajib diisi" },
        { status: 400 }
      );
    }

    const rawGuests = Number(body.guests ?? 2);
    const guests = Number.isFinite(rawGuests) ? Math.max(1, Math.min(20, Math.round(rawGuests))) : 2;
    const status =
      body.status === "completed" || body.status === "cancelled" ? body.status : "scheduled";

    const newPlan = PlanRepository.createPlan(
      {
        id: body.id || `plan_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        placeId: body.placeId,
        date: body.date,
        time: body.time,
        guests,
        status,
        notes: body.notes || "",
        createdAt: new Date().toISOString(),
      },
      userId
    );

    return NextResponse.json({ success: true, data: newPlan }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

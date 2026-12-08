import { NextRequest, NextResponse } from "next/server";
import { BUDGET_RANGE, DEFAULT_PREFERENCE, DISTANCE_RANGE } from "@/lib/constants";
import type { Activity, Atmosphere, Category, Facility, UserPreference } from "@/lib/types";
import { getSessionUser } from "@/server/auth";
import { PreferenceRepository } from "@/server/db/repository";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const session = await getSessionUser();
    const { searchParams } = new URL(req.url);
    const userId = session?.id || searchParams.get("userId") || "default_user";
    const pref = PreferenceRepository.getPreference(userId);
    return NextResponse.json({ success: true, data: pref });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getSessionUser();
    const body = await req.json();
    const userId = session?.id || (typeof body.userId === "string" && body.userId) || "default_user";

    const rawBudget = Number(body.maxBudget ?? DEFAULT_PREFERENCE.maxBudget);
    const maxBudget = Number.isFinite(rawBudget)
      ? Math.max(BUDGET_RANGE.min, Math.min(BUDGET_RANGE.max, Math.round(rawBudget)))
      : DEFAULT_PREFERENCE.maxBudget;

    const rawDist = Number(body.maxDistanceKm ?? DEFAULT_PREFERENCE.maxDistanceKm);
    const maxDistanceKm = Number.isFinite(rawDist)
      ? Math.max(DISTANCE_RANGE.min, Math.min(DISTANCE_RANGE.max, rawDist))
      : DEFAULT_PREFERENCE.maxDistanceKm;

    const pref: UserPreference = {
      activity: typeof body.activity === "string" && body.activity ? (body.activity as Activity) : null,
      category: typeof body.category === "string" && body.category ? (body.category as Category) : null,
      maxBudget,
      maxDistanceKm,
      atmospheres: Array.isArray(body.atmospheres) ? (body.atmospheres as Atmosphere[]) : [],
      facilities: Array.isArray(body.facilities) ? (body.facilities as Facility[]) : [],
    };

    const saved = PreferenceRepository.savePreference(userId, pref);
    return NextResponse.json({ success: true, data: saved.preference, preferenceId: saved.preferenceId });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

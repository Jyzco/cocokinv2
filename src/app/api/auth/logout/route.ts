import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie } from "@/server/auth";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const res = NextResponse.json({ success: true });
  clearSessionCookie(res, req);
  return res;
}

import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { referralClick } from "@/modules/platform/referrals";
import { getSettings } from "@/modules/platform/settings";

export async function GET(request: Request, { params }: RouteContext<"/r/[code]">) {
  const { code } = await params;
  const db = getDb();
  const response = NextResponse.redirect(new URL("/register", request.url));
  if (/^[A-Za-z0-9_-]{12}$/.test(code) && (await getSettings(db)).flags.referrals && await referralClick(db, code)) {
    response.cookies.set("vibekit_ref", code, { httpOnly: true, sameSite: "lax", secure: new URL(request.url).protocol === "https:", path: "/", maxAge: 30 * 86400 });
  }
  return response;
}

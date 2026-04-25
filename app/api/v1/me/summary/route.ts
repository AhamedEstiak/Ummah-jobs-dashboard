import { NextResponse } from "next/server";

import { mapMeSummaryResponse } from "@/lib/api/mobile/me-mapper";
import { requireMobileUserAuth } from "@/lib/api/mobile/require-mobile-user";

export async function GET(request: Request) {
  const auth = await requireMobileUserAuth(request);
  if (!auth.ok) return auth.response;

  return NextResponse.json({ data: mapMeSummaryResponse(auth.ctx.user) });
}

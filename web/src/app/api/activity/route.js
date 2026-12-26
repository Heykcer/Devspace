import { NextResponse } from "next/server";
import { ensureDbReady, ActivityLog } from "@/core/models/index.js";
import { getSessionUser } from "@/core/auth.js";
import { checkRateLimit, rateLimitResponse } from "@/core/rate-limit.js";
import { getPaginationParams, paginatedResponse } from "@/core/pagination.js";

export async function GET(request) {
  const rl = await checkRateLimit(request, { keyPrefix: "activity:get", limit: 120 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await ensureDbReady();
  const { searchParams } = new URL(request.url);
  const { page, limit, offset, order } = getPaginationParams(searchParams, { defaultLimit: 20 });

  const { rows, count } = await ActivityLog.findAndCountAll({ where: { userId: session.id }, limit, offset, order });
  return NextResponse.json(paginatedResponse({ rows, count, page, limit }));
}

import {requestOriginAllowed} from '@/core/request-origin.mjs';
import { NextResponse } from "next/server";
import { ensureDbReady, Notification } from "@/core/models/index.js";
import { getSessionUser } from "@/core/auth.js";
import { checkRateLimit, rateLimitResponse } from "@/core/rate-limit.js";
import { getPaginationParams, paginatedResponse } from "@/core/pagination.js";

export async function GET(request) {
  const rl = await checkRateLimit(request, { keyPrefix: "notif:get", limit: 120 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await ensureDbReady();
  const { searchParams } = new URL(request.url);
  const { page, limit, offset, order } = getPaginationParams(searchParams, { defaultLimit: 15 });

  const { rows, count } = await Notification.findAndCountAll({
    where: { userId: session.id },
    limit,
    offset,
    order,
  });

  const unreadCount = await Notification.count({ where: { userId: session.id, isRead: false } });
  return NextResponse.json({ ...paginatedResponse({ rows, count, page, limit }), unreadCount });
}

export async function PATCH(request) {
 if(!requestOriginAllowed(request))return Response.json({error:'Cross-origin mutation denied.'},{status:403});
  const rl = await checkRateLimit(request, { keyPrefix: "notif:patch", limit: 60 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await ensureDbReady();
  const body = await request.json().catch(() => ({}));
  if (body.id) {
    await Notification.update({ isRead: true }, { where: { id: body.id, userId: session.id } });
  } else {
    await Notification.update({ isRead: true }, { where: { userId: session.id, isRead: false } });
  }

  return NextResponse.json({ ok: true });
}

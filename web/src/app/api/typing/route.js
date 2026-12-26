import {requestOriginAllowed} from '@/core/request-origin.mjs';
import { NextResponse } from "next/server";
import { ensureDbReady, TypingSession, ActivityLog } from "@/core/models/index.js";
import { getSessionUser } from "@/core/auth.js";
import { checkRateLimit, rateLimitResponse } from "@/core/rate-limit.js";

export async function GET(request) {
  const rl = await checkRateLimit(request, { keyPrefix: "typing:get", limit: 120 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await ensureDbReady();
  const sessions = await TypingSession.findAll({
    where: { userId: session.id },
    order: [["createdAt", "DESC"]],
    limit: 20,
  });

  const bestWpm = (await TypingSession.max("wpm", { where: { userId: session.id } })) || 0;
  return NextResponse.json({ sessions, bestWpm });
}

export async function POST(request) {
 if(!requestOriginAllowed(request))return Response.json({error:'Cross-origin mutation denied.'},{status:403});
  const rl = await checkRateLimit(request, { keyPrefix: "typing:post", limit: 60 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const wpm = Math.max(0, Math.min(400, parseInt(body.wpm, 10) || 0));
  const accuracy = Math.max(0, Math.min(100, parseInt(body.accuracy, 10) || 0));
  const mode = String(body.mode || "cpp").slice(0, 30);

  await ensureDbReady();
  const saved = await TypingSession.create({ userId: session.id, mode, wpm, accuracy });

  await ActivityLog.create({
    userId: session.id,
    username: session.username,
    action: "typing.completed",
    target: `${mode.toUpperCase()} — ${wpm} WPM (${accuracy}%)`,
  });

  return NextResponse.json({ data: saved }, { status: 201 });
}

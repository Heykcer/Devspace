import {requestOriginAllowed} from '@/core/request-origin.mjs';
import { NextResponse } from "next/server";
import { Op } from "sequelize";
import { ensureDbReady, Doc, ActivityLog, User } from "@/core/models/index.js";
import { getSessionUser } from "@/core/auth.js";
import { checkRateLimit, rateLimitResponse } from "@/core/rate-limit.js";
import { getPaginationParams, paginatedResponse } from "@/core/pagination.js";

export async function GET(request) {
  const rl = await checkRateLimit(request, { keyPrefix: "docs:get", limit: 120 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await ensureDbReady();
  const { searchParams } = new URL(request.url);
  const { page, limit, offset, search, order } = getPaginationParams(searchParams, {
    allowedSorts: ["updatedAt", "createdAt", "title"],
    defaultSort: "updatedAt",
  });

  const where = { userId: session.id };
  const category = searchParams.get("category");
  if (category && category !== "all") where.category = category;
  if (search) {
    where[Op.or] = [
      { title: { [Op.iLike]: `%${search}%` } },
      { tags: { [Op.iLike]: `%${search}%` } },
    ];
  }

  const { rows, count } = await Doc.findAndCountAll({ where, limit, offset, order });
  return NextResponse.json(paginatedResponse({ rows, count, page, limit }));
}

export async function POST(request) {
 if(!requestOriginAllowed(request))return Response.json({error:'Cross-origin mutation denied.'},{status:403});
  const rl = await checkRateLimit(request, { keyPrefix: "docs:post", limit: 60 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const title = String(body.title || "Untitled").trim().slice(0, 180);

  await ensureDbReady();
  const doc = await Doc.create({
    userId: session.id,
    lastEditedBy: session.username,
    title,
    category: String(body.category || "docs").slice(0, 30),
    tags: String(body.tags || "").slice(0, 200),
    content: String(body.content || "").slice(0, 200000),
  });

  await ActivityLog.create({
    userId: session.id,
    username: session.username,
    action: "doc.created",
    target: `${doc.category}: ${doc.title}`,
  });

  return NextResponse.json({ data: doc }, { status: 201 });
}

export async function PUT(request) {
 if(!requestOriginAllowed(request))return Response.json({error:'Cross-origin mutation denied.'},{status:403});
  const rl = await checkRateLimit(request, { keyPrefix: "docs:put", limit: 60 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  if (!body.id) return NextResponse.json({ error: "id is required" }, { status: 400 });

  await ensureDbReady();
  const doc = await Doc.findOne({ where: { id: body.id, userId: session.id } });
  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (body.title !== undefined) doc.title = String(body.title).trim().slice(0, 180);
  if (body.tags !== undefined) doc.tags = String(body.tags).slice(0, 200);
  if (body.content !== undefined) doc.content = String(body.content).slice(0, 200000);
  doc.lastEditedBy = session.username;
  await doc.save();

  await ActivityLog.create({
    userId: session.id,
    username: session.username,
    action: "doc.updated",
    target: `${doc.category}: ${doc.title}`,
  });

  return NextResponse.json({ data: doc });
}

export async function DELETE(request) {
 if(!requestOriginAllowed(request))return Response.json({error:'Cross-origin mutation denied.'},{status:403});
  const rl = await checkRateLimit(request, { keyPrefix: "docs:del", limit: 60 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

  await ensureDbReady();
  const deleted = await Doc.destroy({ where: { id, userId: session.id } });
  if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

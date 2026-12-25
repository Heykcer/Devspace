import { NextResponse } from "next/server";
import { Op } from "sequelize";
import { ensureDbReady, Problem, User, ActivityLog, Notification } from "@/core/models/index.js";
import { getSessionUser } from "@/core/auth.js";
import { checkRateLimit, rateLimitResponse } from "@/core/rate-limit.js";
import { getPaginationParams, paginatedResponse } from "@/core/pagination.js";

export async function GET(request) {
  const rl = checkRateLimit(request, { keyPrefix: "problems:get", limit: 120 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await ensureDbReady();
  const { searchParams } = new URL(request.url);
  const { page, limit, offset, search, order } = getPaginationParams(searchParams, {
    allowedSorts: ["createdAt", "updatedAt", "title", "difficulty"],
  });

  const where = { userId: session.id };
  const status = searchParams.get("status");
  const platform = searchParams.get("platform");
  const topic = searchParams.get("topic");
  if (status && status !== "All") where.status = status;
  if (platform && platform !== "All") where.platform = platform;
  if (topic && topic !== "All") where.topic = topic;
  if (search) where.title = { [Op.iLike]: `%${search}%` };

  const { rows, count } = await Problem.findAndCountAll({ where, limit, offset, order });
  return NextResponse.json(paginatedResponse({ rows, count, page, limit }));
}

export async function POST(request) {
  const rl = checkRateLimit(request, { keyPrefix: "problems:post", limit: 60 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const title = String(body.title || "").trim().slice(0, 160);
  if (!title) return NextResponse.json({ error: "Title is required" }, { status: 400 });

  await ensureDbReady();
  const problem = await Problem.create({
    userId: session.id,
    title,
    platform: String(body.platform || "ICPC").slice(0, 40),
    topic: String(body.topic || "DP").slice(0, 60),
    difficulty: String(body.difficulty || "Medium").slice(0, 20),
    status: String(body.status || "Todo").slice(0, 20),
    url: String(body.url || "").slice(0, 300),
    notes: String(body.notes || ""),
  });

  if (problem.status === "Solved" || problem.status === "Upsolved") {
    await User.increment({ score: 10 }, { where: { id: session.id } });
  }

  await ActivityLog.create({
    userId: session.id,
    username: session.username,
    action: `problem.${problem.status.toLowerCase()}`,
    target: `${problem.platform}: ${problem.title}`,
  });

  return NextResponse.json({ data: problem }, { status: 201 });
}

export async function PATCH(request) {
  const rl = checkRateLimit(request, { keyPrefix: "problems:patch", limit: 60 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { id, status } = body;
  if (!id || !status) return NextResponse.json({ error: "id and status are required" }, { status: 400 });

  await ensureDbReady();
  const problem = await Problem.findOne({ where: { id, userId: session.id } });
  if (!problem) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const wasSolved = problem.status === "Solved" || problem.status === "Upsolved";
  const nowSolved = status === "Solved" || status === "Upsolved";

  problem.status = String(status).slice(0, 20);
  await problem.save();

  if (!wasSolved && nowSolved) {
    await User.increment({ score: 10 }, { where: { id: session.id } });
    await Notification.create({
      userId: session.id,
      title: "Problem Solved (+10 pts)",
      message: `Marked "${problem.title}" as ${status}.`,
    });
  }

  await ActivityLog.create({
    userId: session.id,
    username: session.username,
    action: `problem.${status.toLowerCase()}`,
    target: `${problem.platform}: ${problem.title}`,
  });

  return NextResponse.json({ data: problem });
}

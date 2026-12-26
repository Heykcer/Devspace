import {requestOriginAllowed} from '@/core/request-origin.mjs';
import { NextResponse } from "next/server";
import { ensureDbReady, Schedule, Plan, Notification, ActivityLog } from "@/core/models/index.js";
import { getSessionUser } from "@/core/auth.js";
import { checkRateLimit, rateLimitResponse } from "@/core/rate-limit.js";

export async function GET(request) {
  const rl = await checkRateLimit(request, { keyPrefix: "planner:get", limit: 120 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await ensureDbReady();
  const [schedules, plans] = await Promise.all([
    Schedule.findAll({ where: { userId: session.id }, order: [["scheduledAt", "ASC"]] }),
    Plan.findAll({ where: { userId: session.id }, order: [["createdAt", "DESC"]] }),
  ]);

  return NextResponse.json({ schedules, plans });
}

export async function POST(request) {
 if(!requestOriginAllowed(request))return Response.json({error:'Cross-origin mutation denied.'},{status:403});
  const rl = await checkRateLimit(request, { keyPrefix: "planner:post", limit: 60 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  await ensureDbReady();

  if (body.type === "schedule") {
    const title = String(body.title || "").trim().slice(0, 160);
    if (!title || !body.scheduledAt || !Number.isFinite(Date.parse(body.scheduledAt))) {
      return NextResponse.json({ error: "Title and scheduledAt are required" }, { status: 400 });
    }
    const schedule = await Schedule.create({
      userId: session.id,
      title,
      category: String(body.category || "Contest").slice(0, 40),
      scheduledAt: new Date(body.scheduledAt),
      notes: String(body.notes || ""),
    });

    await Notification.create({
      userId: session.id,
      title: "Schedule Created",
      message: `${schedule.category}: ${schedule.title}`,
    });

    await ActivityLog.create({
      userId: session.id,
      username: session.username,
      action: "schedule.created",
      target: schedule.title,
    });

    return NextResponse.json({ data: schedule }, { status: 201 });
  }

  const title = String(body.title || "").trim().slice(0, 160);
  if (!title) return NextResponse.json({ error: "Plan title is required" }, { status: 400 });

  const rawMilestones = Array.isArray(body.milestones) ? body.milestones : [];
  const milestones = rawMilestones.slice(0, 100).map((m, idx) => ({
    id: `${Date.now()}-${idx}`,
    text: String(m).trim().slice(0, 140),
    done: false,
  }));

  const plan = await Plan.create({
    userId: session.id,
    title,
    status: "Active",
    progress: 0,
    milestones,
  });

  await ActivityLog.create({
    userId: session.id,
    username: session.username,
    action: "plan.created",
    target: plan.title,
  });

  return NextResponse.json({ data: plan }, { status: 201 });
}

export async function PATCH(request) {
 if(!requestOriginAllowed(request))return Response.json({error:'Cross-origin mutation denied.'},{status:403});
  const rl = await checkRateLimit(request, { keyPrefix: "planner:patch", limit: 60 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  await ensureDbReady();

  const plan = await Plan.findOne({ where: { id: body.planId, userId: session.id } });
  if (!plan) return NextResponse.json({ error: "Plan not found" }, { status: 404 });

  const milestones = (plan.milestones || []).map((m) =>
    m.id === body.milestoneId ? { ...m, done: !m.done } : m
  );
  const doneCount = milestones.filter((m) => m.done).length;
  const progress = milestones.length > 0 ? Math.round((doneCount / milestones.length) * 100) : 0;

  plan.milestones = milestones;
  plan.progress = progress;
  plan.status = progress === 100 ? "Completed" : "Active";
  await plan.save();

  if (progress === 100) {
    await Notification.create({
      userId: session.id,
      title: "Plan Completed",
      message: `All milestones completed for "${plan.title}".`,
    });
  }

  return NextResponse.json({ data: plan });
}

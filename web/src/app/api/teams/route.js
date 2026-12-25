import { NextResponse } from "next/server";
import { ensureDbReady, Team, TeamMember, User, Problem, ActivityLog, Notification } from "@/core/models/index.js";
import { getSessionUser } from "@/core/auth.js";
import { checkRateLimit, rateLimitResponse } from "@/core/rate-limit.js";

export async function GET(request) {
  const rl = checkRateLimit(request, { keyPrefix: "teams:get", limit: 120 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await ensureDbReady();
  const mine = await TeamMember.findAll({ where: { userId: session.id } });
  const ids = mine.map(m => m.teamId);
  const teams = await Team.findAll({ where: { id: ids } });
  const memberships = await TeamMember.findAll({ where: { teamId: ids } });
  const users = await User.findAll({ where: { id: [...new Set([session.id, ...memberships.map(m => m.userId)])] }, attributes: ["id", "username", "displayName", "role", "score"] });
  for (const u of users) u.score = await Problem.count({ where: { userId: u.id, status: ["Solved", "Upsolved"] } });
  users.sort((a,b) => b.score-a.score);

  const userMap = new Map(users.map((u) => [u.id, u]));
  const enrichedTeams = teams.map((t) => {
    const members = memberships
      .filter((m) => m.teamId === t.id)
      .map((m) => ({ ...userMap.get(m.userId)?.toJSON(), teamRole: m.role }))
      .filter((m) => m.id);
    const totalScore = members.reduce((sum, m) => sum + (m.score || 0), 0);
    return { ...t.toJSON(), members, totalScore };
  });

  enrichedTeams.sort((a, b) => b.totalScore - a.totalScore);

  return NextResponse.json({
    teams: enrichedTeams.map(t => ({ ...t, canManage: t.createdBy === session.id })),
    leaderboard: users,
  });
}

export async function POST(request) {
  const rl = checkRateLimit(request, { keyPrefix: "teams:post", limit: 40 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  await ensureDbReady();

  if (body.action === "join") return NextResponse.json({ error: "Ask the team owner to add you." }, { status: 403 });
  if (body.action === "invite") {
    const team = await Team.findOne({ where: { id: body.teamId, createdBy: session.id } });
    if (!team) return NextResponse.json({ error: "Team not found" }, { status: 404 });
    const member = await User.findOne({ where: { username: String(body.username || "").trim().toLowerCase() } });
    if (!member) return NextResponse.json({ error: "User not found" }, { status: 404 });
    await TeamMember.findOrCreate({ where: { teamId: team.id, userId: member.id }, defaults: { role: "Member" } });
    return NextResponse.json({ ok: true });
  }

  const name = String(body.name || "").trim().slice(0, 80);
  if (!name) return NextResponse.json({ error: "Team name is required" }, { status: 400 });

  const existing = await Team.findOne({ where: { name } });
  if (existing) return NextResponse.json({ error: "Team name already exists" }, { status: 409 });

  const team = await Team.create({
    name,
    track: String(body.track || "ICPC").slice(0, 40),
    createdBy: session.id,
  });

  await TeamMember.create({ teamId: team.id, userId: session.id, role: "Lead" });
  await ActivityLog.create({
    userId: session.id,
    username: session.username,
    action: "team.created",
    target: team.name,
  });

  return NextResponse.json({ data: team }, { status: 201 });
}

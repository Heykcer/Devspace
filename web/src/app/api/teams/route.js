import { NextResponse } from "next/server";
import { ensureDbReady, Team, TeamMember, User, ActivityLog, Notification } from "@/core/models/index.js";
import { getSessionUser } from "@/core/auth.js";
import { checkRateLimit, rateLimitResponse } from "@/core/rate-limit.js";

export async function GET(request) {
  const rl = checkRateLimit(request, { keyPrefix: "teams:get", limit: 120 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await ensureDbReady();
  const [teams, memberships, users] = await Promise.all([
    Team.findAll({ order: [["createdAt", "DESC"]] }),
    TeamMember.findAll(),
    User.findAll({
      attributes: ["id", "username", "displayName", "role", "score"],
      order: [["score", "DESC"]],
    }),
  ]);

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
    teams: enrichedTeams,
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

  if (body.action === "join" && body.teamId) {
    const team = await Team.findByPk(body.teamId);
    if (!team) return NextResponse.json({ error: "Team not found" }, { status: 404 });

    await TeamMember.findOrCreate({
      where: { teamId: team.id, userId: session.id },
      defaults: { role: "Member" },
    });

    await ActivityLog.create({
      userId: session.id,
      username: session.username,
      action: "team.joined",
      target: team.name,
    });

    await Notification.create({
      userId: session.id,
      title: "Joined Team",
      message: `You joined ${team.name} (${team.track}).`,
    });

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

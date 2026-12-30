import { Op } from "sequelize";
import { ProjectMember, Team, TeamMember, User } from "@/core/models/index.js";

export async function getUserTeams(userId) {
  const memberships = await TeamMember.findAll({ where: { userId } });
  const teamIds = memberships.map((m) => m.teamId);
  if (!teamIds.length) return [];
  return Team.findAll({ where: { id: { [Op.in]: teamIds } }, attributes: ["id", "name", "track"] });
}

export async function getProjectRosterMap(projects) {
  const projectIds = projects.map((p) => p.id);
  if (!projectIds.length) return new Map();

  const rows = await ProjectMember.findAll({ where: { projectId: { [Op.in]: projectIds } } });
  const userIds = Array.from(new Set([...projects.map((p) => p.userId), ...rows.map((r) => r.userId)]));
  const users = userIds.length
    ? await User.findAll({
        where: { id: { [Op.in]: userIds } },
        attributes: ["id", "username", "displayName"],
      })
    : [];
  const userMap = new Map(users.map((u) => [u.id, u.toJSON()]));

  const rosterMap = new Map();
  for (const p of projects) {
    const members = [];
    const seen = new Set();
    const owner = userMap.get(p.userId);
    if (owner) {
      members.push({ ...owner, userId: owner.id, role: "lead", isOwner: true });
      seen.add(owner.id);
    }
    for (const r of rows) {
      if (r.projectId !== p.id || seen.has(r.userId)) continue;
      const u = userMap.get(r.userId);
      if (u) {
        members.push({ ...u, userId: u.id, role: r.role, isOwner: false });
        seen.add(u.id);
      }
    }
    rosterMap.set(p.id, members);
  }
  return rosterMap;
}

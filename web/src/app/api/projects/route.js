import { NextResponse } from "next/server";
import { Op } from "sequelize";
import { randomUUID } from "node:crypto";
import { requestOriginAllowed } from "@/core/request-origin.mjs";
import {
  ActivityLog,
  Notification,
  Project,
  ProjectMember,
  Team,
  TeamMember,
  User,
  ensureDbReady,
} from "@/core/models/index.js";
import { getSessionUser } from "@/core/auth.js";
import { checkRateLimit, rateLimitResponse } from "@/core/rate-limit.js";
import { getPaginationParams, paginatedResponse } from "@/core/pagination.js";
import {
  PROJECT_CATEGORIES,
  PROJECT_ROLES,
  SDLC_PHASES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  canEditTask,
  canMoveTask,
  canToggleTaskChecklist,
  normalizeTask,
  sanitizeRepoUrl,
} from "@/modules/projects/rules.mjs";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const reply = (error, status) => NextResponse.json({ error }, { status });

async function access(request) {
  const rl = await checkRateLimit(request, { keyPrefix: "projects", limit: 90 });
  if (!rl.allowed) return { error: rateLimitResponse(rl.retryAfterSec) };
  const session = await getSessionUser();
  if (!session) return { error: reply("Sign in first", 401) };
  await ensureDbReady();
  return { userId: session.id, username: session.username };
}

async function getUserTeams(userId) {
  const memberships = await TeamMember.findAll({ where: { userId } });
  const teamIds = memberships.map((m) => m.teamId);
  if (!teamIds.length) return [];
  return Team.findAll({ where: { id: { [Op.in]: teamIds } }, attributes: ["id", "name", "track"] });
}

async function getProjectRosterMap(projects) {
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

export async function GET(request) {
  const a = await access(request);
  if (a.error) return a.error;

  const { searchParams } = new URL(request.url);
  const { page, limit, offset, search, order } = getPaginationParams(searchParams, {
    allowedSorts: ["createdAt", "updatedAt", "title"],
  });

  const [teams, directMemberships] = await Promise.all([
    getUserTeams(a.userId),
    ProjectMember.findAll({ where: { userId: a.userId } }),
  ]);
  const teamIds = teams.map((t) => t.id);
  const memberProjectIds = directMemberships.map((m) => m.projectId);

  const orClauses = [{ userId: a.userId }];
  if (memberProjectIds.length) orClauses.push({ id: { [Op.in]: memberProjectIds } });
  if (teamIds.length) orClauses.push({ teamId: { [Op.in]: teamIds } });

  const archived = searchParams.get("archived") === "true";
  const category = searchParams.get("category");

  const where = { [Op.or]: orClauses, archived };
  if (category && category !== "All" && PROJECT_CATEGORIES.includes(category)) {
    where.category = category;
  }
  if (search) {
    where.title = { [Op.iLike]: `%${search}%` };
  }

  const { rows, count } = await Project.findAndCountAll({ where, limit, offset, order });
  const rosterMap = await getProjectRosterMap(rows);

  const data = rows.map((p) => {
    const json = p.toJSON();
    const members = rosterMap.get(p.id) || [];
    const me = members.find((m) => m.userId === a.userId);
    json.tasks = (json.tasks || []).map(normalizeTask).filter(Boolean);
    json.members = members;
    json.isOwner = json.userId === a.userId;
    json.myRole = json.isOwner ? "lead" : me?.role || "member";
    return json;
  });

  return NextResponse.json({
    ...paginatedResponse({ rows: data, count, page, limit }),
    teams,
    currentUsername: a.username,
  });
}

export async function POST(request) {
  if (!requestOriginAllowed(request)) return reply("Cross-origin mutation denied.", 403);
  const a = await access(request);
  if (a.error) return a.error;

  const b = await request.json().catch(() => null);
  if (!b || typeof b.title !== "string" || !b.title.trim() || !PROJECT_CATEGORIES.includes(b.category)) {
    return reply("Valid title and category required", 400);
  }

  let teamId = null;
  if (b.teamId) {
    if (!UUID_RE.test(String(b.teamId))) return reply("Invalid team", 400);
    const member = await TeamMember.findOne({ where: { teamId: b.teamId, userId: a.userId } });
    if (!member) return reply("You are not a member of the selected team", 403);
    teamId = b.teamId;
  }

  const sdlcPhase = SDLC_PHASES.includes(b.sdlcPhase) ? b.sdlcPhase : "Discovery";
  const data = await Project.create({
    userId: a.userId,
    title: b.title.trim().slice(0, 160),
    category: b.category,
    description: String(b.description || "").slice(0, 10000),
    repoUrl: sanitizeRepoUrl(b.repoUrl),
    techStack: String(b.techStack || "").trim().slice(0, 200),
    sdlcPhase,
    archived: false,
    teamId,
    tasks: [],
  });

  await ProjectMember.findOrCreate({
    where: { projectId: data.id, userId: a.userId },
    defaults: { role: "lead" },
  });

  return NextResponse.json({ data }, { status: 201 });
}

export async function PATCH(request) {
  if (!requestOriginAllowed(request)) return reply("Cross-origin mutation denied.", 403);
  const a = await access(request);
  if (a.error) return a.error;

  const b = await request.json().catch(() => null);
  if (!b || typeof b.id !== "string" || !UUID_RE.test(b.id)) {
    return reply("Invalid project", 400);
  }

  const teams = await getUserTeams(a.userId);
  const teamIds = teams.map((t) => t.id);

  return Project.sequelize.transaction(async (transaction) => {
    const p = await Project.findOne({ where: { id: b.id }, transaction, lock: transaction.LOCK.UPDATE });
    if (!p) return reply("Project not found", 404);

    const directMember = await ProjectMember.findOne({
      where: { projectId: p.id, userId: a.userId },
      transaction,
    });
    const isOwner = p.userId === a.userId;
    const isLead = isOwner || directMember?.role === "lead";
    const isTeamMember = !!p.teamId && teamIds.includes(p.teamId);
    if (!isOwner && !directMember && !isTeamMember) {
      return reply("Project not found", 404);
    }

    // Collaborator roster management (lead only)
    if (b.action === "inviteMember") {
      if (!isLead) return reply("Only project leads can invite members", 403);
      const uname = String(b.username || "").trim().toLowerCase();
      if (!uname) return reply("Username is required", 400);
      const targetUser = await User.findOne({ where: { username: uname }, transaction });
      if (!targetUser) return reply("User not found", 404);
      const role = PROJECT_ROLES.includes(b.role) ? b.role : "member";
      await ProjectMember.findOrCreate({
        where: { projectId: p.id, userId: targetUser.id },
        defaults: { role },
        transaction,
      });
      if (targetUser.id !== a.userId) {
        await Notification.create(
          {
            userId: targetUser.id,
            title: "Added to Project",
            message: `@${a.username} added you as ${role} on "${p.title}".`,
          },
          { transaction }
        );
      }
      return NextResponse.json({ data: p });
    }

    if (b.action === "setMemberRole") {
      if (!isLead) return reply("Only project leads can update member roles", 403);
      if (!UUID_RE.test(String(b.memberUserId || ""))) return reply("Invalid member", 400);
      if (b.memberUserId === p.userId) return reply("Cannot change owner role", 400);
      const role = PROJECT_ROLES.includes(b.role) ? b.role : "member";
      await ProjectMember.update(
        { role },
        { where: { projectId: p.id, userId: b.memberUserId }, transaction }
      );
      return NextResponse.json({ data: p });
    }

    if (b.action === "removeMember") {
      if (!isLead) return reply("Only project leads can remove members", 403);
      if (!UUID_RE.test(String(b.memberUserId || ""))) return reply("Invalid member", 400);
      if (b.memberUserId === p.userId) return reply("Cannot remove project owner", 400);
      await ProjectMember.destroy({
        where: { projectId: p.id, userId: b.memberUserId },
        transaction,
      });
      return NextResponse.json({ data: p });
    }

    if (b.action === "updateMeta") {
      if (!isLead) return reply("Only project leads can update project details", 403);
      if (typeof b.title === "string" && b.title.trim()) p.title = b.title.trim().slice(0, 160);
      if (PROJECT_CATEGORIES.includes(b.category)) p.category = b.category;
      if (typeof b.description === "string") p.description = b.description.slice(0, 10000);
      if (typeof b.repoUrl === "string") p.repoUrl = sanitizeRepoUrl(b.repoUrl);
      if (typeof b.techStack === "string") p.techStack = b.techStack.trim().slice(0, 200);
      if (SDLC_PHASES.includes(b.sdlcPhase)) p.sdlcPhase = b.sdlcPhase;
      if (isOwner && typeof b.archived === "boolean") p.archived = b.archived;
      if (isOwner && b.teamId !== undefined) {
        if (!b.teamId) {
          p.teamId = null;
        } else {
          if (!UUID_RE.test(String(b.teamId))) return reply("Invalid team", 400);
          if (!teamIds.includes(b.teamId)) return reply("You are not a member of the selected team", 403);
          p.teamId = b.teamId;
        }
      }
      await p.save({ transaction });
      return NextResponse.json({ data: p });
    }

    let tasks = (p.tasks || []).map(normalizeTask).filter(Boolean);
    let assignedUser = null;
    let assignedTaskTitle = "";

    if (b.action === "add" && typeof b.title === "string" && b.title.trim() && tasks.length < 200) {
      const next = normalizeTask({
        id: randomUUID(),
        title: b.title,
        description: b.description || "",
        blocks: Array.isArray(b.blocks) ? b.blocks : [],
        status: TASK_STATUSES.includes(b.status) ? b.status : "Todo",
        priority: TASK_PRIORITIES.includes(b.priority) ? b.priority : "Medium",
        dueDate: b.dueDate || "",
        tags: b.tags || "",
        assignee: b.assignee || "",
        createdBy: a.username,
      });
      if (next) {
        tasks = [...tasks, next];
        assignedTaskTitle = next.title;
        if (next.assignee && next.assignee !== a.username) assignedUser = next.assignee;
      }
    } else if (b.action === "edit" && tasks.some((t) => t.id === b.taskId)) {
      const prevTask = tasks.find((t) => t.id === b.taskId);
      if (!canEditTask(prevTask, a.username, isOwner)) {
        return reply("Only the task creator can edit this task", 403);
      }
      const updated = normalizeTask({
        ...prevTask,
        title: typeof b.title === "string" && b.title.trim() ? b.title : prevTask.title,
        description: b.description !== undefined ? b.description : prevTask.description,
        blocks: b.blocks !== undefined ? b.blocks : prevTask.blocks,
        priority: TASK_PRIORITIES.includes(b.priority) ? b.priority : prevTask.priority,
        dueDate: b.dueDate !== undefined ? b.dueDate : prevTask.dueDate,
        tags: b.tags !== undefined ? b.tags : prevTask.tags,
        assignee: b.assignee !== undefined ? b.assignee : prevTask.assignee,
        status: TASK_STATUSES.includes(b.status) ? b.status : prevTask.status,
      });
      if (updated) {
        tasks = tasks.map((t) => (t.id === b.taskId ? updated : t));
        if (updated.assignee && updated.assignee !== prevTask.assignee && updated.assignee !== a.username) {
          assignedUser = updated.assignee;
          assignedTaskTitle = updated.title;
        }
      }
    } else if (b.action === "move" && TASK_STATUSES.includes(b.status) && tasks.some((t) => t.id === b.taskId)) {
      const targetTask = tasks.find((t) => t.id === b.taskId);
      if (!canMoveTask(targetTask, a.username, isOwner)) {
        return reply("Only the task creator or assignee can change task status", 403);
      }
      tasks = tasks.map((t) => (t.id === b.taskId ? { ...t, status: b.status } : t));
    } else if (b.action === "toggleTodo" && typeof b.blockId === "string" && tasks.some((t) => t.id === b.taskId)) {
      const targetTask = tasks.find((t) => t.id === b.taskId);
      if (!canToggleTaskChecklist(targetTask, a.username, isOwner)) {
        return reply("Only the task creator or assignee can update checklist items", 403);
      }
      const nextBlocks = (targetTask.blocks || []).map((blk) =>
        blk.id === b.blockId && blk.type === "todo" ? { ...blk, checked: Boolean(b.checked) } : blk
      );
      const updated = normalizeTask({ ...targetTask, blocks: nextBlocks });
      if (updated) {
        tasks = tasks.map((t) => (t.id === b.taskId ? updated : t));
      }
    } else if (b.action === "remove" && tasks.some((t) => t.id === b.taskId)) {
      const targetTask = tasks.find((t) => t.id === b.taskId);
      if (!canEditTask(targetTask, a.username, isOwner)) {
        return reply("Only the task creator can remove this task", 403);
      }
      tasks = tasks.filter((t) => t.id !== b.taskId);
    } else {
      return reply("Invalid task action", 400);
    }

    p.tasks = tasks;
    await p.save({ transaction });

    if (assignedUser) {
      const recipient = await User.findOne({ where: { username: assignedUser }, transaction });
      if (recipient) {
        await Notification.create(
          {
            userId: recipient.id,
            title: "Task Assigned",
            message: `@${a.username} assigned "${assignedTaskTitle}" to you in ${p.title}.`,
          },
          { transaction }
        );
      }
      await ActivityLog.create(
        {
          userId: a.userId,
          username: a.username,
          action: "task.assigned",
          target: `${p.title}: ${assignedTaskTitle} → @${assignedUser}`,
        },
        { transaction }
      );
    }

    return NextResponse.json({ data: p });
  });
}

export async function DELETE(request) {
  if (!requestOriginAllowed(request)) return reply("Cross-origin mutation denied.", 403);
  const a = await access(request);
  if (a.error) return a.error;

  const id = new URL(request.url).searchParams.get("id");
  if (!id || !UUID_RE.test(id)) return reply("Invalid project", 400);

  const deleted = await Project.destroy({ where: { id, userId: a.userId } });
  if (!deleted) return reply("Project not found or not owned by you", 404);
  await ProjectMember.destroy({ where: { projectId: id } });
  return NextResponse.json({ ok: true });
}

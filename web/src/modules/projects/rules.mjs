import { planningFields } from "./planning.mjs";

export const SDLC_PHASES = Object.freeze([
  "Discovery",
  "Design",
  "Implementation",
  "Testing",
  "Deployed",
]);

export const TASK_PRIORITIES = Object.freeze(["Low", "Medium", "High", "Urgent"]);
export const TASK_STATUSES = Object.freeze(["Todo", "Doing", "Done"]);
export const PROJECT_CATEGORIES = Object.freeze(["Personal", "Client", "Hackathon"]);
export const PROJECT_ROLES = Object.freeze(["lead", "member"]);
export const TASK_BLOCK_TYPES = Object.freeze([
  "text",
  "heading",
  "subheading",
  "bullet",
  "number",
  "todo",
  "quote",
  "callout",
  "code",
  "divider",
  "mermaid",
  "equation",
  "toggle",
  "markdown",
]);

export function sanitizeRepoUrl(raw) {
  const value = String(raw || "").trim().slice(0, 300);
  if (!value) return "";
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return "";
    }
    return parsed.toString().slice(0, 300);
  } catch {
    return "";
  }
}

export function normalizeTaskBlocks(rawBlocks) {
  if (!Array.isArray(rawBlocks)) return [];
  const seen = new Set();
  const out = [];
  for (const b of rawBlocks.slice(0, 50)) {
    if (!b || typeof b !== "object") continue;
    const id = String(b.id || "").trim().slice(0, 64);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const type = TASK_BLOCK_TYPES.includes(b.type) ? b.type : "text";
    const text = String(b.text || "").slice(0, 8000);
    out.push({ id, type, text, checked: b.checked === true });
  }
  return out;
}

export function blocksToSummary(blocks) {
  return blocks
    .map((b) => {
      if (b.type === "divider") return "---";
      if (b.type === "todo") return `[${b.checked ? "x" : " "}] ${b.text}`;
      return b.text;
    })
    .filter((s) => s.trim().length > 0)
    .join("\n")
    .slice(0, 4000);
}

export function normalizeTask(task) {
  if (!task || typeof task !== "object") return null;
  const title = String(task.title || "").trim().slice(0, 160);
  if (!title) return null;
  const status = TASK_STATUSES.includes(task.status) ? task.status : "Todo";
  const priority = TASK_PRIORITIES.includes(task.priority) ? task.priority : "Medium";
  const rawDate = String(task.dueDate || "").trim().slice(0, 32);
  const dueDate = /^\d{4}-\d{2}-\d{2}/.test(rawDate) ? rawDate.slice(0, 10) : "";
  const tags = String(task.tags || "")
    .split(",")
    .map((t) => t.trim().slice(0, 24))
    .filter(Boolean)
    .slice(0, 6)
    .join(", ");
  const assignee = String(task.assignee || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 40);
  const createdBy = String(task.createdBy || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 40);
  const blocks = normalizeTaskBlocks(task.blocks);
  const description =
    blocks.length > 0
      ? blocksToSummary(blocks)
      : String(task.description || "").trim().slice(0, 4000);

  return {
    id: String(task.id || ""),
    title,
    description,
    blocks,
    status,
    priority,
    dueDate,
    tags,
    assignee,
    createdBy,
    ...planningFields(task),
  };
}

function normalizeUser(username) {
  return String(username || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 40);
}

export function canEditTask(task, username, isOwner = false) {
  if (!task) return false;
  const actor = normalizeUser(username);
  if (!actor) return false;
  if (task.createdBy) return task.createdBy === actor;
  return Boolean(isOwner);
}

export function canMoveTask(task, username, isOwner = false) {
  if (!task) return false;
  const actor = normalizeUser(username);
  if (!actor) return false;
  if (canEditTask(task, actor, isOwner)) return true;
  return Boolean(task.assignee) && task.assignee === actor;
}

export function canToggleTaskChecklist(task, username, isOwner = false) {
  return canMoveTask(task, username, isOwner);
}

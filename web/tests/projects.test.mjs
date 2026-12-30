import test from "node:test";
import assert from "node:assert/strict";
import {
  PROJECT_ROLES,
  SDLC_PHASES,
  TASK_PRIORITIES,
  canEditTask,
  canMoveTask,
  canToggleTaskChecklist,
  sanitizeRepoUrl,
  normalizeTask,
} from "../src/modules/projects/rules.mjs";

test("SDLC phases, task priorities, and project roles match expected values", () => {
  assert.deepEqual(SDLC_PHASES, ["Discovery", "Design", "Implementation", "Testing", "Deployed"]);
  assert.deepEqual(TASK_PRIORITIES, ["Low", "Medium", "High", "Urgent"]);
  assert.deepEqual(PROJECT_ROLES, ["lead", "member"]);
});

test("sanitizeRepoUrl allows http/https and rejects javascript/invalid URLs", () => {
  assert.equal(sanitizeRepoUrl("https://github.com/org/repo"), "https://github.com/org/repo");
  assert.equal(sanitizeRepoUrl("http://localhost:3000/repo"), "http://localhost:3000/repo");
  assert.equal(sanitizeRepoUrl("javascript:alert(1)"), "");
  assert.equal(sanitizeRepoUrl("not a url"), "");
  assert.equal(sanitizeRepoUrl(""), "");
});

test("normalizeTask preserves legacy tasks and sanitizes rich fields", () => {
  const legacy = normalizeTask({ id: "t1", title: "Setup DB", status: "Doing" });
  assert.deepEqual(legacy, {
    id: "t1",
    title: "Setup DB",
    description: "",
    blocks: [],
    status: "Doing",
    priority: "Medium",
    dueDate: "",
    tags: "",
    assignee: "",
    createdBy: "",
  });

  const rich = normalizeTask({
    id: "t2",
    title: "  Ship API  ",
    description: "  Add **auth** and `rateLimit`  ",
    status: "Invalid",
    priority: "Urgent",
    dueDate: "2026-12-31T10:00:00Z",
    tags: "api, auth, , db",
    assignee: "  Tanjil_Dev ",
    createdBy: "  Lead_User ",
  });
  assert.deepEqual(rich, {
    id: "t2",
    title: "Ship API",
    description: "Add **auth** and `rateLimit`",
    blocks: [],
    status: "Todo",
    priority: "Urgent",
    dueDate: "2026-12-31",
    tags: "api, auth, db",
    assignee: "tanjil_dev",
    createdBy: "lead_user",
  });

  const withBlocks = normalizeTask({
    id: "t3",
    title: "Notion task",
    blocks: [
      { id: "b1", type: "heading", text: "Overview" },
      { id: "b2", type: "todo", text: "Write tests", checked: true },
    ],
  });
  assert.equal(withBlocks.blocks.length, 2);
  assert.equal(withBlocks.blocks[1].checked, true);
  assert.equal(withBlocks.description, "Overview\n[x] Write tests");

  assert.equal(normalizeTask({ id: "t3", title: "   " }), null);
});

test("task permissions: creator edits, assignee only moves status and toggles checklist", () => {
  const task = normalizeTask({
    id: "t4",
    title: "Build Auth",
    assignee: "dev_b",
    createdBy: "lead_a",
  });

  assert.equal(canEditTask(task, "lead_a", false), true);
  assert.equal(canEditTask(task, "dev_b", false), false);
  assert.equal(canEditTask(task, "dev_b", true), false);

  assert.equal(canMoveTask(task, "lead_a", false), true);
  assert.equal(canMoveTask(task, "dev_b", false), true);
  assert.equal(canMoveTask(task, "other_c", false), false);

  assert.equal(canToggleTaskChecklist(task, "dev_b", false), true);
  assert.equal(canToggleTaskChecklist(task, "other_c", false), false);
});

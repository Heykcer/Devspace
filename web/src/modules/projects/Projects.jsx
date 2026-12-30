"use client";

import { useEffect, useState } from "react";
import ProjectWorkspaceLink from "@/modules/projects/components/ProjectWorkspaceLink.jsx";
import TaskModalEditor from "@/modules/projects/components/TaskModalEditor.jsx";
import { useToast } from "@/components/ToastProvider.jsx";
import { InlinePreview } from "@/modules/workspace/InlineEditor.jsx";
import {
  PROJECT_CATEGORIES,
  PROJECT_ROLES,
  SDLC_PHASES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  canEditTask,
  canMoveTask,
  canToggleTaskChecklist,
} from "@/modules/projects/rules.mjs";

import { planningSummary, taskBlockers } from "./planning.mjs";

const PRIORITY_BADGE = {
  Low: "ds-badge",
  Medium: "ds-badge",
  High: "ds-badge ds-badge-gold",
  Urgent: "ds-badge bg-danger-soft text-danger",
};

export default function Projects() {
  const toast = useToast();
  const [list, setList] = useState([]);
  const [teams, setTeams] = useState([]);
  const [currentUsername, setCurrentUsername] = useState("");
  const [active, setActive] = useState(null);
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);

  // UI view state
  const [showNewProject, setShowNewProject] = useState(false);
  const [tab, setTab] = useState("Board");

  // Filters
  const [filterCat, setFilterCat] = useState("All");
  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [assigneeFilter, setAssigneeFilter] = useState("All");
  const [taskSearch, setTaskSearch] = useState("");
  const [phaseFilter, setPhaseFilter] = useState("All");
  const [kindFilter, setKindFilter] = useState("All");
  const [boardView, setBoardView] = useState("Board");

  // Create project form
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Personal");
  const [teamId, setTeamId] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [techStack, setTechStack] = useState("");

  // Metadata edit state for selected project
  const [metaForm, setMetaForm] = useState(null);

  // Collaborator invite state
  const [inviteUsername, setInviteUsername] = useState("");
  const [inviteRole, setInviteRole] = useState("member");

  // Task modal state (add / edit)
  const [taskModal, setTaskModal] = useState({ open: false, mode: "add", task: null });

  async function load(p = page) {
    try {
      const params = new URLSearchParams({
        page: String(p),
        archived: String(showArchived),
        category: filterCat,
        search,
      });
      const r = await fetch(`/api/projects?${params.toString()}`, { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) throw Error(d.error);
      setList(d.data || []);
      setTeams(d.teams || []);
      setCurrentUsername(d.currentUsername || "");
      setHasNext(d.pagination?.hasNext || false);
      setPage(p);
      setActive((old) => (d.data.some((x) => x.id === old) ? old : d.data[0]?.id || null));
    } catch (e) {
      toast.error(e.message || "Could not load projects");
    }
  }

  useEffect(() => {
    load(1);
  }, [filterCat, search, showArchived]);

  const project = list.find((p) => p.id === active);

  useEffect(() => {
    setTaskModal({ open: false, mode: "add", task: null });
    setAssigneeFilter("All");
    setTaskSearch("");
    setPhaseFilter("All");
    setKindFilter("All");
    if (project) {
      setMetaForm({
        title: project.title || "",
        category: project.category || "Personal",
        description: project.description || "",
        repoUrl: project.repoUrl || "",
        techStack: project.techStack || "",
        sdlcPhase: project.sdlcPhase || "Discovery",
        teamId: project.teamId || "",
      });
    } else {
      setMetaForm(null);
    }
  }, [project?.id, project?.updatedAt]);

  async function save(method, body) {
    setBusy(true);
    try {
      const r = await fetch("/api/projects", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error);
      await load(method === "POST" ? 1 : page);
      if (d.data?.id) setActive(d.data.id);
      if (method === "POST") toast.success("Project created");
      else if (body.action === "add") toast.success("Task created");
      else if (body.action === "edit") toast.success("Task updated");
      else if (body.action === "remove") toast.info("Task removed");
      else if (body.action === "move") toast.success(`Moved to ${body.status}`);
      else if (body.action === "inviteMember") toast.success("Collaborator invited");
      else if (body.action === "removeMember") toast.info("Collaborator removed");
      else if (body.action === "updateMeta") toast.success("Project settings saved");
      return true;
    } catch (e) {
      toast.error(e.message || "Action failed");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function deleteProject(id) {
    const ok = await toast.confirm("Permanently delete this project and all its tasks?", {
      title: "Delete project",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/projects?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      const d = await r.json();
      if (!r.ok) throw Error(d.error);
      toast.info("Project deleted");
      await load(1);
    } catch (e) {
      toast.error(e.message || "Could not delete project");
    } finally {
      setBusy(false);
    }
  }

  const totalTasks = (project?.tasks || []).length;
  const doneTasks = (project?.tasks || []).filter((t) => t.status === "Done").length;
  const teamName = (id) => teams.find((t) => t.id === id)?.name || "Guild";
  const members = project?.members || [];
  const isOwner = Boolean(
    project &&
      currentUsername &&
      members.some((m) => m.userId === project.userId && m.username === currentUsername)
  );
  const isLead = project?.myRole === "lead" || project?.isOwner;

  const allTasks = project?.tasks || [];
  const summary = planningSummary(allTasks);
  const filteredTasks = (project?.tasks || []).filter((t) => {
    if (phaseFilter !== "All" && (t.phase || "Unassigned") !== phaseFilter) return false;
    if (kindFilter !== "All" && (t.kind || "task") !== kindFilter) return false;
    if (assigneeFilter === "Mine" && t.assignee !== currentUsername) return false;
    if (assigneeFilter === "Unassigned" && t.assignee) return false;
    if (!["All", "Mine", "Unassigned"].includes(assigneeFilter) && t.assignee !== assigneeFilter) return false;
    if (taskSearch.trim()) {
      const q = taskSearch.trim().toLowerCase();
      const hay = `${t.title} ${t.tags || ""} ${t.assignee || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4 projects-page">
      {/* Slim Header */}
      <header className="ds-panel flex flex-wrap items-center justify-between gap-4 !py-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="ds-eyebrow">ENGINEERING</span>
            <span className="ds-badge font-mono">
              {list.length} Projects · {doneTasks}/{totalTasks} Tasks Done
            </span>
          </div>
          <h1 className="mt-1 font-display font-bold">Ship clean builds.</h1>
        </div>

        <button
          type="button"
          onClick={() => setShowNewProject((v) => !v)}
          className={showNewProject ? "secondary-action" : "ds-button"}
        >
          {showNewProject ? "Close" : "+ New project"}
        </button>
      </header>

      {/* Collapsible Create Project Drawer */}
      {showNewProject && (
        <form
          className="ds-panel grid grid-cols-1 gap-2.5 sm:grid-cols-6"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              await save("POST", {
                title,
                category,
                teamId: teamId || null,
                repoUrl,
                techStack,
              })
            ) {
              setTitle("");
              setRepoUrl("");
              setTechStack("");
              setShowNewProject(false);
            }
          }}
        >
          <input
            id="project-title"
            name="title"
            className="ds-field sm:col-span-2"
            aria-label="Project name"
            placeholder="Project name"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <select
            id="project-category"
            name="category"
            aria-label="Project category"
            className="ds-field"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {PROJECT_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select
            id="project-team"
            name="teamId"
            aria-label="Optional guild link"
            className="ds-field"
            value={teamId}
            onChange={(e) => setTeamId(e.target.value)}
          >
            <option value="">No guild link</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                Guild: {t.name}
              </option>
            ))}
          </select>
          <input
            id="project-stack"
            name="techStack"
            className="ds-field"
            aria-label="Tech stack"
            placeholder="Tech stack"
            value={techStack}
            onChange={(e) => setTechStack(e.target.value)}
          />
          <button className="ds-button" disabled={busy}>
            Create project
          </button>
          <input
            id="project-repo"
            name="repoUrl"
            className="ds-field sm:col-span-6"
            type="url"
            aria-label="Repository URL"
            placeholder="Repository URL (optional, https://github.com/...)"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
          />
        </form>
      )}

      {/* Compact Project Filter & Switcher */}
      <div className="ds-panel space-y-3 !p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {["All", ...PROJECT_CATEGORIES].map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={filterCat === c}
                onClick={() => setFilterCat(c)}
                className="academy-tab !py-1 !px-3 text-xs"
              >
                {c}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              aria-label="Search projects"
              className="ds-field !w-44 !py-1 text-xs"
            />
            <label className="flex items-center gap-1.5 text-xs font-bold">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => setShowArchived(e.target.checked)}
              />
              Archived
            </label>
            <div className="flex items-center gap-1 text-xs font-bold text-muted">
              <button
                className="secondary-action !py-0.5 !px-2 text-xs"
                disabled={page === 1}
                onClick={() => load(page - 1)}
              >
                ‹
              </button>
              <span className="font-mono px-1">P{page}</span>
              <button
                className="secondary-action !py-0.5 !px-2 text-xs"
                disabled={!hasNext}
                onClick={() => load(page + 1)}
              >
                ›
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {list.map((p) => (
            <button
              key={p.id}
              onClick={() => setActive(p.id)}
              className={`rounded-lg border-2 border-line px-3 py-1.5 text-left text-xs transition-all ${
                active === p.id
                  ? "bg-primary text-onprimary shadow-[2px_2px_0_var(--border)]"
                  : "bg-soft text-ink hover:bg-selected"
              }`}
            >
              <span className="font-bold">{p.title}</span>
              <span className={`ml-2 font-mono text-[10px] ${active === p.id ? "opacity-90" : "text-muted"}`}>
                {p.sdlcPhase || "Discovery"}
              </span>
            </button>
          ))}
          {list.length === 0 && (
            <p className="w-full py-2 text-center text-xs text-muted">
              No {showArchived ? "archived " : ""}projects found. Click <strong>+ New project</strong> to create one.
            </p>
          )}
        </div>
      </div>

      {/* Selected Project Workspace */}
      {project && metaForm && (
        <div className="space-y-4">
          {/* Project Title Bar & Sub-Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-line pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold">{project.title}</h2>
              <span className="ds-badge">{project.category}</span>
              <span className="ds-badge ds-badge-gold">{project.sdlcPhase || "Discovery"}</span>
              {project.repoUrl && (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-xs underline"
                >
                  Repo ↗
                </a>
              )}
            </div>

            <nav aria-label="Project sections" className="flex gap-1.5">
              {[
                ["Board", `Board (${totalTasks})`],
                ["Collaborators", `Collaborators (${members.length})`],
                ["Settings", "Settings & Docs"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={tab === key}
                  onClick={() => setTab(key)}
                  className="academy-tab"
                >
                  {label}
                </button>
              ))}
            </nav>
          </div>

          {/* TAB 1: KANBAN BOARD (Default & Task-First) */}
          {tab === "Board" && (
            <div className="space-y-4">
              {/* Task Search, Assignee Filter & + Add Task */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="search"
                    value={taskSearch}
                    onChange={(e) => setTaskSearch(e.target.value)}
                    placeholder="Find a task or #tag..."
                    aria-label="Search tasks"
                    className="ds-field !w-56 !py-1.5 text-xs"
                  />
                  <select
                    aria-label="Filter tasks by assignee"
                    className="ds-field !w-auto !py-1.5 text-xs font-bold"
                    value={assigneeFilter}
                    onChange={(e) => setAssigneeFilter(e.target.value)}
                  >
                    <option value="All">All assignees ({totalTasks})</option>
                    {currentUsername && <option value="Mine">Assigned to me (@{currentUsername})</option>}
                    <option value="Unassigned">Unassigned</option>
                    {members.map((m) => (
                      <option key={m.userId} value={m.username}>
                        @{m.username}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap gap-2">
                  <select aria-label="Filter by SDLC phase" className="ds-field !w-auto" value={phaseFilter} onChange={e => setPhaseFilter(e.target.value)}>{["All", "Unassigned", ...SDLC_PHASES].map(p => <option key={p} value={p}>{p === "All" ? "All phases" : p}</option>)}</select>
                  <select aria-label="Filter by task type" className="ds-field !w-auto" value={kindFilter} onChange={e => setKindFilter(e.target.value)}><option value="All">All types</option><option value="task">Tasks</option><option value="milestone">Milestones</option></select>
                  <select aria-label="Task view" className="ds-field !w-auto" value={boardView} onChange={e => setBoardView(e.target.value)}><option>Board</option><option>List</option></select>
                </div>
                <button
                  type="button"
                  onClick={() => setTaskModal({ open: true, mode: "add", task: null })}
                  className="ds-button !py-1.5 !px-3 text-xs"
                >
                  + Add task
                </button>
              </div>

              <section className="ds-panel space-y-3" aria-label="Project planning summary">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-sm">
                  <span>Progress: <strong>{summary.progress}%</strong></span>
                  <span>Blocked: <strong>{summary.blocked}</strong></span>
                  <span>Overdue (UTC): <strong>{summary.overdue}</strong></span>
                  <span>Milestones: <strong>{summary.milestones.filter(t => t.status === "Done").length}/{summary.milestones.length}</strong></span>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">{SDLC_PHASES.map(phase => { const group = allTasks.filter(t => t.phase === phase); return <span className="ds-badge" key={phase}>{phase}: {group.filter(t => t.status === "Done").length}/{group.length}</span>; })}</div>
              </section>
              {boardView === "List" ? (
                <section className="ds-panel overflow-x-auto" aria-label="Task list">
                  <table className="w-full text-left text-sm"><thead><tr>{["Task", "Status", "Phase", "Due", "Blockers"].map(label => <th className="p-2" key={label}>{label}</th>)}</tr></thead><tbody>{filteredTasks.map(t => <tr key={t.id} className="border-t border-line"><td className="p-2"><button type="button" className="text-left font-semibold" onClick={() => setTaskModal({ open: true, mode: "view", task: t })}>{t.kind === "milestone" ? "Milestone: " : ""}{t.title}</button>{t.parentId && <div className="text-xs text-muted">Parent: {allTasks.find(p => p.id === t.parentId)?.title}</div>}</td><td className="p-2">{t.status}</td><td className="p-2">{t.phase || "—"}</td><td className="p-2">{t.dueDate || "—"}</td><td className="p-2">{taskBlockers(t, allTasks).length}</td></tr>)}</tbody></table>
                  {!filteredTasks.length && <p className="p-3 text-muted">No matching tasks.</p>}
                </section>
              ) : (
              /* 3-Column Kanban Board */
              <div className="grid gap-4 md:grid-cols-3">
                {TASK_STATUSES.map((status) => (
                  <section key={status} className="ds-panel kanban-column space-y-3">
                    <h3 className="flex items-center justify-between font-bold">
                      <span>{status}</span>
                      <span className="ds-badge font-mono">
                        {filteredTasks.filter((t) => t.status === status).length}
                      </span>
                    </h3>
                    {filteredTasks
                      .filter((t) => t.status === status)
                      .map((t) => {
                        const todoBlocks = Array.isArray(t.blocks)
                          ? t.blocks.filter((b) => b.type === "todo")
                          : [];
                        const doneCount = todoBlocks.filter((b) => b.checked).length;
                        const allowEdit = canEditTask(t, currentUsername, isOwner);
                        const allowMove = canMoveTask(t, currentUsername, isOwner);
                        return (
                          <div className="kanban-task space-y-2 p-3" key={t.id}>
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => setTaskModal({ open: true, mode: "view", task: t })}
                                className="text-left font-semibold text-sm leading-snug hover:text-primary"
                              >
                                {t.title}
                              </button>
                              <select
                                className="ds-field !w-auto shrink-0 !py-0.5 !px-2 text-[11px] font-bold"
                                aria-label={`Status for ${t.title}`}
                                disabled={busy || !allowMove}
                                value={t.status}
                                onChange={(e) =>
                                  save("PATCH", { id: active, action: "move", taskId: t.id, status: e.target.value })
                                }
                              >
                                {TASK_STATUSES.map((s) => (
                                  <option key={s}>{s}</option>
                                ))}
                              </select>
                            </div>
                            {t.description && (
                              <div className="line-clamp-3 text-xs text-muted leading-relaxed">
                                <InlinePreview text={t.description} />
                              </div>
                            )}
                            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-muted">
                              <span className={PRIORITY_BADGE[t.priority] || "ds-badge"}>{t.priority || "Medium"}</span>
                              {t.assignee && (
                                <span className="rounded border border-line bg-soft px-1.5 py-0.5 text-primary font-bold">
                                  @{t.assignee}
                                </span>
                              )}
                              {todoBlocks.length > 0 && (
                                <span className="rounded border border-line bg-soft px-1.5 py-0.5 font-bold">
                                  ✓ {doneCount}/{todoBlocks.length}
                                </span>
                              )}
                              {t.kind === "milestone" && <span className="ds-badge">Milestone</span>}
                              {t.phase && <span>{t.phase}</span>}
                              {t.parentId && <span>Parent: {allTasks.find(p => p.id === t.parentId)?.title}</span>}
                              {taskBlockers(t, allTasks).length > 0 && <span className="text-danger">Blocked ({taskBlockers(t, allTasks).length})</span>}
                              {t.dueDate && <span>Due: {t.dueDate}</span>}
                              {t.tags && <span>#{t.tags}</span>}
                            </div>
                            <div className="flex items-center gap-3 pt-1">
                              <button
                                type="button"
                                className="small-action"
                                disabled={busy}
                                onClick={() => setTaskModal({ open: true, mode: "view", task: t })}
                              >
                                View
                              </button>
                              {allowEdit && (
                                <>
                                  <button
                                    type="button"
                                    className="small-action"
                                    disabled={busy}
                                    onClick={() => setTaskModal({ open: true, mode: "edit", task: t })}
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    className="small-action text-danger"
                                    disabled={busy}
                                    onClick={async () => {
                                      const ok = await toast.confirm(`Remove "${t.title}"?`, {
                                        title: "Remove task",
                                        confirmLabel: "Remove",
                                      });
                                      if (ok) {
                                        save("PATCH", { id: active, action: "remove", taskId: t.id });
                                      }
                                    }}
                                  >
                                    Remove
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </section>
                ))}
              </div>

              )}

              <TaskModalEditor
                open={taskModal.open}
                mode={taskModal.mode}
                initialTask={taskModal.task}
                members={members}
                tasks={allTasks}
                busy={busy}
                canEdit={
                  taskModal.mode === "add" ||
                  (taskModal.task ? canEditTask(taskModal.task, currentUsername, isOwner) : false)
                }
                canToggleTodo={
                  taskModal.task ? canToggleTaskChecklist(taskModal.task, currentUsername, isOwner) : false
                }
                onToggleTodo={async (blockId, checked) => {
                  if (!taskModal.task) return;
                  await save("PATCH", {
                    id: active,
                    action: "toggleTodo",
                    taskId: taskModal.task.id,
                    blockId,
                    checked,
                  });
                }}
                onClose={() => setTaskModal({ open: false, mode: "add", task: null })}
                onSave={async (payload) => {
                  const ok =
                    (taskModal.mode === "edit" || taskModal.mode === "view") && taskModal.task
                      ? await save("PATCH", {
                          id: active,
                          action: "edit",
                          taskId: taskModal.task.id,
                          ...payload,
                        })
                      : await save("PATCH", {
                          id: active,
                          action: "add",
                          ...payload,
                        });
                  if (ok) {
                    setTaskModal({ open: false, mode: "add", task: null });
                  }
                }}
              />
            </div>
          )}

          {/* TAB 2: COLLABORATORS */}
          {tab === "Collaborators" && (
            <section className="ds-panel space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold">Project collaborators</h3>
                  <p className="ds-muted">
                    Invite any CodeKaisen user by username (independent of 3-person ICPC teams).
                  </p>
                </div>
                <span className="ds-badge font-mono">{members.length} members</span>
              </div>

              {isLead && (
                <form
                  className="flex flex-wrap gap-2"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (
                      await save("PATCH", {
                        id: project.id,
                        action: "inviteMember",
                        username: inviteUsername,
                        role: inviteRole,
                      })
                    ) {
                      setInviteUsername("");
                    }
                  }}
                >
                  <input
                    id="invite-username"
                    name="inviteUsername"
                    className="ds-field flex-1"
                    placeholder="Invite by @username"
                    aria-label="Invite collaborator by username"
                    required
                    value={inviteUsername}
                    onChange={(e) => setInviteUsername(e.target.value)}
                  />
                  <select
                    aria-label="Collaborator role"
                    className="ds-field !w-auto"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                  >
                    {PROJECT_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <button type="submit" disabled={busy} className="ds-button">
                    Add collaborator
                  </button>
                </form>
              )}

              <div className="flex flex-wrap gap-2">
                {members.map((m) => (
                  <div
                    key={m.userId}
                    className="inline-flex items-center gap-2 rounded-lg border-2 border-line bg-soft px-3 py-1.5 text-xs font-semibold"
                  >
                    <span className="font-mono">@{m.username}</span>
                    <span className={`ds-badge ${m.role === "lead" ? "ds-badge-gold" : ""}`}>{m.role}</span>
                    {isLead && !m.isOwner && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            save("PATCH", {
                              id: project.id,
                              action: "setMemberRole",
                              memberUserId: m.userId,
                              role: m.role === "lead" ? "member" : "lead",
                            })
                          }
                          className="small-action"
                        >
                          {m.role === "lead" ? "Make member" : "Make lead"}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            save("PATCH", {
                              id: project.id,
                              action: "removeMember",
                              memberUserId: m.userId,
                            })
                          }
                          className="small-action text-danger"
                        >
                          Remove
                        </button>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* TAB 3: SETTINGS & DOCS */}
          {tab === "Settings" && (
            <div className="space-y-4">
              <section className="ds-panel space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold">Project details &amp; SDLC</h3>
                    {project.techStack && (
                      <p className="font-mono text-xs text-primary">Stack: {project.techStack}</p>
                    )}
                    {project.teamId && (
                      <span className="mt-1 inline-block ds-badge ds-badge-success">
                        Guild: {teamName(project.teamId)}
                      </span>
                    )}
                  </div>
                  {project.isOwner && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          save("PATCH", { id: project.id, action: "updateMeta", archived: !project.archived })
                        }
                        className="secondary-action !py-1.5 !px-3 text-xs"
                      >
                        {project.archived ? "Restore" : "Archive"}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => deleteProject(project.id)}
                        className="secondary-action !py-1.5 !px-3 text-xs text-danger"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>

                {isLead ? (
                  <form
                    className="grid gap-3 border-t border-hairline pt-4 sm:grid-cols-2"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await save("PATCH", { id: project.id, action: "updateMeta", ...metaForm });
                    }}
                  >
                    <label className="text-xs font-bold">
                      Title
                      <input
                        className="ds-field mt-1"
                        required
                        value={metaForm.title}
                        onChange={(e) => setMetaForm((f) => ({ ...f, title: e.target.value }))}
                      />
                    </label>
                    <label className="text-xs font-bold">
                      SDLC Phase
                      <select
                        className="ds-field mt-1"
                        value={metaForm.sdlcPhase}
                        onChange={(e) => setMetaForm((f) => ({ ...f, sdlcPhase: e.target.value }))}
                      >
                        {SDLC_PHASES.map((ph) => (
                          <option key={ph}>{ph}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs font-bold">
                      Repository URL
                      <input
                        type="url"
                        className="ds-field mt-1"
                        placeholder="https://github.com/..."
                        value={metaForm.repoUrl}
                        onChange={(e) => setMetaForm((f) => ({ ...f, repoUrl: e.target.value }))}
                      />
                    </label>
                    <label className="text-xs font-bold">
                      Tech stack
                      <input
                        className="ds-field mt-1"
                        value={metaForm.techStack}
                        onChange={(e) => setMetaForm((f) => ({ ...f, techStack: e.target.value }))}
                      />
                    </label>
                    {project.isOwner && (
                      <label className="text-xs font-bold sm:col-span-2">
                        Optional guild link
                        <select
                          className="ds-field mt-1"
                          value={metaForm.teamId}
                          onChange={(e) => setMetaForm((f) => ({ ...f, teamId: e.target.value || null }))}
                        >
                          <option value="">No guild link</option>
                          {teams.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name} ({t.track})
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    <label className="text-xs font-bold sm:col-span-2">
                      Description / engineering brief
                      <textarea
                        rows={3}
                        className="ds-field mt-1"
                        value={metaForm.description}
                        onChange={(e) => setMetaForm((f) => ({ ...f, description: e.target.value }))}
                      />
                    </label>
                    <div className="sm:col-span-2">
                      <button type="submit" disabled={busy} className="ds-button">
                        Save details
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="whitespace-pre-wrap text-sm text-muted">
                    {project.description || "No engineering brief added yet."}
                  </p>
                )}
              </section>

              <ProjectWorkspaceLink key={project.id} project={project} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

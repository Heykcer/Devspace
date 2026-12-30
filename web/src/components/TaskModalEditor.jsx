"use client";

import { useEffect, useRef, useState } from "react";
import { InlinePreview } from "@/modules/workspace/InlineEditor.jsx";
import { Diagram } from "@/modules/workspace/KnowledgeTools.jsx";
import {
  TASK_BLOCK_TYPES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  blocksToSummary,
} from "@/modules/projects/rules.mjs";

const SLASH_ITEMS = [
  { type: "text", label: "Text", desc: "Plain paragraph", shortcut: "", icon: "T" },
  { type: "heading", label: "Heading 1", desc: "Big section heading", shortcut: "#", icon: "H1" },
  { type: "subheading", label: "Heading 2", desc: "Medium section heading", shortcut: "##", icon: "H2" },
  { type: "todo", label: "To-do list", desc: "Track tasks with a checkbox", shortcut: "[]", icon: "☑" },
  { type: "bullet", label: "Bulleted list", desc: "Simple bulleted list", shortcut: "-", icon: "•" },
  { type: "number", label: "Numbered list", desc: "List with numbering", shortcut: "1.", icon: "1." },
  { type: "toggle", label: "Toggle list", desc: "Collapsible note block", shortcut: ">", icon: "▸" },
  { type: "quote", label: "Quote", desc: "Capture a quote or note", shortcut: '"', icon: "❝" },
  { type: "callout", label: "Callout", desc: "Highlight key information", shortcut: "!", icon: "◈" },
  { type: "code", label: "Code", desc: "Capture a code snippet", shortcut: "```", icon: "</>" },
  { type: "divider", label: "Divider", desc: "Visually divide blocks", shortcut: "---", icon: "—" },
  { type: "mermaid", label: "Mermaid diagram", desc: "Flowchart or architecture", shortcut: "", icon: "◇" },
  { type: "equation", label: "Equation", desc: "Math or complexity note", shortcut: "$$", icon: "∑" },
];

const SHORTCUT_PREFIXES = [
  ["### ", "subheading"],
  ["## ", "subheading"],
  ["# ", "heading"],
  ["[] ", "todo"],
  ["[ ] ", "todo"],
  ["- ", "bullet"],
  ["* ", "bullet"],
  ["1. ", "number"],
  ["> ", "quote"],
  ["```", "code"],
];

function makeBlockId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `blk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function buildInitialBlocks(task) {
  if (Array.isArray(task?.blocks) && task.blocks.length > 0) {
    return task.blocks.map((b) => ({
      id: b.id || makeBlockId(),
      type: TASK_BLOCK_TYPES.includes(b.type) ? b.type : "text",
      text: String(b.text || ""),
      checked: Boolean(b.checked),
    }));
  }
  if (task?.description) {
    return [{ id: makeBlockId(), type: "text", text: String(task.description), checked: false }];
  }
  return [{ id: makeBlockId(), type: "text", text: "", checked: false }];
}

function getNumberIndex(blocks, index) {
  let count = 1;
  for (let i = index - 1; i >= 0; i--) {
    if (blocks[i].type === "number") count++;
    else break;
  }
  return count;
}

function autoResize(el) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
}

function BlockPreviewItem({ block, numberIndex, canToggleTodo = false, busy = false, onToggleTodo }) {
  if (block.type === "divider") {
    return <hr className="my-3 border-t border-line" />;
  }
  if (block.type === "heading") {
    return (
      <h3 className="mt-3 text-xl font-bold tracking-tight">
        <InlinePreview text={block.text} />
      </h3>
    );
  }
  if (block.type === "subheading") {
    return (
      <h4 className="mt-2 text-base font-semibold">
        <InlinePreview text={block.text} />
      </h4>
    );
  }
  if (block.type === "bullet") {
    return (
      <div className="flex items-start gap-2.5 pl-1 text-sm leading-relaxed">
        <span className="mt-0.5 font-bold text-primary">•</span>
        <div className="min-w-0 flex-1">
          <InlinePreview text={block.text} />
        </div>
      </div>
    );
  }
  if (block.type === "number") {
    return (
      <div className="flex items-start gap-2 pl-1 text-sm leading-relaxed">
        <span className="font-mono text-xs font-bold text-muted">{numberIndex}.</span>
        <div className="min-w-0 flex-1">
          <InlinePreview text={block.text} />
        </div>
      </div>
    );
  }
  if (block.type === "todo") {
    return (
      <div className="flex items-start gap-2.5 text-sm leading-relaxed">
        <input
          type="checkbox"
          disabled={busy || !canToggleTodo}
          checked={Boolean(block.checked)}
          onChange={(e) => onToggleTodo?.(block.id, e.target.checked)}
          className="mt-1 h-4 w-4 accent-primary disabled:cursor-not-allowed"
        />
        <div className={`min-w-0 flex-1 ${block.checked ? "line-through text-muted" : ""}`}>
          <InlinePreview text={block.text} />
        </div>
      </div>
    );
  }
  if (block.type === "quote") {
    return (
      <blockquote className="border-l-3 border-primary pl-3.5 text-sm italic text-muted">
        <InlinePreview text={block.text} />
      </blockquote>
    );
  }
  if (block.type === "callout") {
    return (
      <div className="flex items-start gap-2.5 rounded-lg border border-line bg-soft px-3.5 py-2.5 text-sm">
        <span className="font-mono text-xs text-primary">◈</span>
        <div className="min-w-0 flex-1">
          <InlinePreview text={block.text} />
        </div>
      </div>
    );
  }
  if (block.type === "code") {
    return (
      <pre className="overflow-x-auto rounded-lg border border-line bg-soft px-3.5 py-2.5 font-mono text-xs">
        <code>{block.text}</code>
      </pre>
    );
  }
  if (block.type === "mermaid") {
    return <Diagram source={block.text} />;
  }
  if (block.type === "equation") {
    return (
      <pre className="overflow-x-auto rounded-lg bg-soft px-3 py-2 text-center font-mono text-xs">
        {block.text}
      </pre>
    );
  }
  if (block.type === "toggle") {
    return (
      <details className="rounded-lg bg-soft/60 px-3 py-2 text-sm">
        <summary className="cursor-pointer font-medium">
          <InlinePreview text={block.text.split("\n")[0] || "Toggle"} />
        </summary>
        {block.text.includes("\n") && (
          <div className="mt-1.5 pl-4 text-muted">
            <InlinePreview text={block.text.split("\n").slice(1).join("\n")} />
          </div>
        )}
      </details>
    );
  }
  return (
    <div className="text-sm leading-relaxed">
      <InlinePreview text={block.text} />
    </div>
  );
}

export default function TaskModalEditor({
  open,
  mode = "add",
  initialTask = null,
  members = [],
  busy = false,
  canEdit = true,
  canToggleTodo = true,
  onToggleTodo,
  onClose,
  onSave,
}) {
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState("Todo");
  const [priority, setPriority] = useState("Medium");
  const [dueDate, setDueDate] = useState("");
  const [tags, setTags] = useState("");
  const [assignee, setAssignee] = useState("");
  const [blocks, setBlocks] = useState(() => buildInitialBlocks(null));
  const [previewMode, setPreviewMode] = useState(false);

  // Slash menu state
  const [slashTargetId, setSlashTargetId] = useState(null);
  const [slashQuery, setSlashQuery] = useState("");
  const [slashIndex, setSlashIndex] = useState(0);

  const blockRefs = useRef(new Map());

  useEffect(() => {
    if (!open) return;
    setTitle(initialTask?.title || "");
    setStatus(TASK_STATUSES.includes(initialTask?.status) ? initialTask.status : "Todo");
    setPriority(TASK_PRIORITIES.includes(initialTask?.priority) ? initialTask.priority : "Medium");
    setDueDate(initialTask?.dueDate || "");
    setTags(initialTask?.tags || "");
    setAssignee(initialTask?.assignee || "");
    setBlocks(buildInitialBlocks(initialTask));
    setPreviewMode(mode === "view" || !canEdit);
    setSlashTargetId(null);
    setSlashQuery("");
    setSlashIndex(0);
  }, [open, initialTask, mode, canEdit]);

  useEffect(() => {
    if (!open) return;
    for (const el of blockRefs.current.values()) {
      autoResize(el);
    }
  }, [open, blocks, previewMode]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e) {
      if (e.key === "Escape" && !busy) {
        if (slashTargetId) {
          e.preventDefault();
          setSlashTargetId(null);
          return;
        }
        onClose?.();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, busy, onClose, slashTargetId]);

  if (!open) return null;

  const filteredSlashItems = SLASH_ITEMS.filter((item) => {
    const q = slashQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.label.toLowerCase().includes(q) ||
      item.type.toLowerCase().includes(q) ||
      item.desc.toLowerCase().includes(q)
    );
  });

  function focusBlock(id, toEnd = true) {
    requestAnimationFrame(() => {
      const el = blockRefs.current.get(id);
      if (!el) return;
      el.focus();
      if (toEnd && typeof el.setSelectionRange === "function") {
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    });
  }

  function updateBlock(id, patch) {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  }

  function insertBlockAfter(index, type = "text", initialText = "") {
    if (blocks.length >= 50) return null;
    const newId = makeBlockId();
    setBlocks((prev) => {
      const next = [...prev];
      next.splice(index + 1, 0, { id: newId, type, text: initialText, checked: false });
      return next;
    });
    focusBlock(newId);
    return newId;
  }

  function removeBlockAt(index) {
    const target = blocks[index];
    if (!target) return;
    if (blocks.length <= 1) {
      updateBlock(target.id, { type: "text", text: "", checked: false });
      focusBlock(target.id);
      return;
    }
    const prevBlock = blocks[index - 1] || blocks[index + 1];
    setBlocks((prev) => prev.filter((_, i) => i !== index));
    if (prevBlock) focusBlock(prevBlock.id);
  }

  function moveBlock(index, dir) {
    const target = index + dir;
    if (target < 0 || target >= blocks.length) return;
    setBlocks((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  }

  function applySlashType(block, type) {
    const cleaned = block.text.startsWith("/") ? "" : block.text;
    updateBlock(block.id, { type, text: cleaned });
    setSlashTargetId(null);
    setSlashQuery("");
    setSlashIndex(0);
    if (type === "divider") {
      const idx = blocks.findIndex((b) => b.id === block.id);
      if (idx !== -1) insertBlockAfter(idx, "text");
    } else {
      focusBlock(block.id);
    }
  }

  function applyInlineFormat(block, el, mark) {
    const start = el.selectionStart;
    const end = el.selectionEnd;
    if (start === end) return;
    const nextText =
      block.text.slice(0, start) +
      mark +
      block.text.slice(start, end) +
      mark +
      block.text.slice(end);
    updateBlock(block.id, { text: nextText });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + mark.length, end + mark.length);
    });
  }

  function handleBlockChange(block, index, nextVal) {
    if (nextVal === "---" && block.type === "text") {
      updateBlock(block.id, { type: "divider", text: "" });
      setSlashTargetId(null);
      insertBlockAfter(index, "text");
      return;
    }

    if (block.type === "text") {
      for (const [prefix, nextType] of SHORTCUT_PREFIXES) {
        if (nextVal.startsWith(prefix)) {
          updateBlock(block.id, { type: nextType, text: nextVal.slice(prefix.length) });
          setSlashTargetId(null);
          return;
        }
      }
    }

    updateBlock(block.id, { text: nextVal });

    if (nextVal.startsWith("/") && !nextVal.includes("\n")) {
      setSlashTargetId(block.id);
      setSlashQuery(nextVal.slice(1));
      setSlashIndex(0);
    } else if (slashTargetId === block.id) {
      setSlashTargetId(null);
      setSlashQuery("");
    }
  }

  function handleBlockKeyDown(e, block, index) {
    const isSlashOpen = slashTargetId === block.id && filteredSlashItems.length > 0;

    if (isSlashOpen) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSlashIndex((i) => (i + 1) % filteredSlashItems.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSlashIndex((i) => (i - 1 + filteredSlashItems.length) % filteredSlashItems.length);
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        const chosen = filteredSlashItems[slashIndex] || filteredSlashItems[0];
        if (chosen) applySlashType(block, chosen.type);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setSlashTargetId(null);
        return;
      }
    }

    if ((e.ctrlKey || e.metaKey) && ["b", "i", "e"].includes(e.key.toLowerCase())) {
      e.preventDefault();
      const key = e.key.toLowerCase();
      const mark = key === "b" ? "**" : key === "i" ? "*" : "`";
      applyInlineFormat(block, e.currentTarget, mark);
      return;
    }

    const isMultilineCode =
      block.type === "code" || block.type === "mermaid" || block.type === "equation";

    if (e.key === "Enter" && !e.shiftKey && !isMultilineCode) {
      e.preventDefault();
      if (
        (block.type === "bullet" || block.type === "number" || block.type === "todo") &&
        block.text.trim() === ""
      ) {
        updateBlock(block.id, { type: "text" });
        return;
      }
      const nextType =
        block.type === "bullet" || block.type === "number" || block.type === "todo"
          ? block.type
          : "text";
      insertBlockAfter(index, nextType);
      return;
    }

    if (e.key === "Backspace" && block.text === "" && e.currentTarget.selectionStart === 0) {
      e.preventDefault();
      if (block.type !== "text") {
        updateBlock(block.id, { type: "text" });
      } else if (blocks.length > 1) {
        removeBlockAt(index);
      }
      return;
    }

    if (e.key === "ArrowUp" && e.currentTarget.selectionStart === 0 && index > 0) {
      const prev = blocks[index - 1];
      if (prev && prev.type !== "divider") {
        e.preventDefault();
        focusBlock(prev.id);
      }
    }

    if (
      e.key === "ArrowDown" &&
      e.currentTarget.selectionStart === block.text.length &&
      index < blocks.length - 1
    ) {
      const next = blocks[index + 1];
      if (next && next.type !== "divider") {
        e.preventDefault();
        focusBlock(next.id, false);
      }
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const cleanedBlocks = blocks.filter(
      (b) => b.type === "divider" || b.text.trim().length > 0
    );
    const description = blocksToSummary(cleanedBlocks);
    await onSave({
      title,
      status,
      priority,
      dueDate,
      tags,
      assignee,
      blocks: cleanedBlocks,
      description,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={mode === "add" ? "Create task" : "Task details"}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) {
          onClose?.();
        }
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="ds-panel flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden !p-0"
      >
        {/* Minimal Notion-style Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel px-6 py-3">
          <div className="flex items-center gap-2 text-xs text-muted">
            <span className="font-mono font-bold uppercase tracking-wider">
              {mode === "add" ? "New Task" : previewMode ? "View Task" : "Edit Task"}
            </span>
            <span>·</span>
            <span className="font-mono">
              {blocks.length} {blocks.length === 1 ? "block" : "blocks"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {(canEdit || !previewMode) && (
              <button
                type="button"
                aria-label={previewMode ? "Switch to edit mode" : "Switch to preview mode"}
                className="secondary-action !py-1 !px-3 text-xs"
                onClick={() => setPreviewMode((v) => !v)}
              >
                {previewMode ? "Edit" : "Preview"}
              </button>
            )}
            {!previewMode && canEdit && (
              <button
                type="submit"
                disabled={busy || !title.trim()}
                className="ds-button !py-1 !px-4 text-xs"
              >
                {busy ? "Saving..." : mode === "add" ? "Create task" : "Save changes"}
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              aria-label="Close task editor"
              className="secondary-action !py-1 !px-2.5 text-xs"
              onClick={() => onClose?.()}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Scrollable Notion Document Canvas */}
        <div className="flex-1 overflow-y-auto px-8 py-7 sm:px-12">
          <div className="mx-auto max-w-3xl space-y-6">
            {/* Borderless Notion Page Title */}
            {previewMode ? (
              <h1 className="ws-title text-3xl font-bold tracking-tight">{title || "Untitled"}</h1>
            ) : (
              <input
                id="modal-task-title"
                name="taskTitle"
                type="text"
                required
                autoFocus
                placeholder="Untitled"
                aria-label="Task title"
                className="ws-title w-full bg-transparent text-3xl font-bold tracking-tight outline-none placeholder:text-muted/50"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (blocks[0]) focusBlock(blocks[0].id);
                  }
                }}
              />
            )}

            {/* Compact Notion-style Properties Strip */}
            {previewMode ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-y border-line/70 py-3 sm:grid-cols-5">
                <div className="space-y-0.5 text-xs">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
                    Status
                  </span>
                  <span className="inline-block py-1 font-semibold">{status}</span>
                </div>
                <div className="space-y-0.5 text-xs">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
                    Assignee
                  </span>
                  <span className="inline-block py-1 font-semibold">
                    {assignee ? `@${assignee}` : "Unassigned"}
                  </span>
                </div>
                <div className="space-y-0.5 text-xs">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
                    Priority
                  </span>
                  <span className="inline-block py-1 font-semibold">{priority}</span>
                </div>
                <div className="space-y-0.5 text-xs">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
                    Due date
                  </span>
                  <span className="inline-block py-1 font-mono text-muted">
                    {dueDate || "None"}
                  </span>
                </div>
                <div className="col-span-2 space-y-0.5 text-xs sm:col-span-1">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
                    Tags
                  </span>
                  <span className="inline-block py-1 font-mono text-muted">
                    {tags || "None"}
                  </span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-y border-line/70 py-3 sm:grid-cols-5">
              <label className="space-y-0.5 text-xs">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
                  Status
                </span>
                <select
                  id="modal-task-status"
                  className="w-full rounded bg-transparent py-1 text-xs font-semibold outline-none hover:bg-soft focus:bg-soft"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  {TASK_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-0.5 text-xs">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
                  Assignee
                </span>
                <select
                  id="modal-task-assignee"
                  className="w-full rounded bg-transparent py-1 text-xs font-semibold outline-none hover:bg-soft focus:bg-soft"
                  value={assignee}
                  onChange={(e) => setAssignee(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {members.map((m) => (
                    <option key={m.userId} value={m.username}>
                      @{m.username}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-0.5 text-xs">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
                  Priority
                </span>
                <select
                  id="modal-task-priority"
                  className="w-full rounded bg-transparent py-1 text-xs font-semibold outline-none hover:bg-soft focus:bg-soft"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  {TASK_PRIORITIES.map((pr) => (
                    <option key={pr} value={pr}>
                      {pr}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-0.5 text-xs">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
                  Due date
                </span>
                <input
                  id="modal-task-due"
                  type="date"
                  className="w-full rounded bg-transparent py-1 text-xs outline-none hover:bg-soft focus:bg-soft"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </label>

              <label className="col-span-2 space-y-0.5 text-xs sm:col-span-1">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
                  Tags
                </span>
                <input
                  id="modal-task-tags"
                  type="text"
                  placeholder="api, ui, db"
                  className="w-full rounded bg-transparent py-1 text-xs outline-none placeholder:text-muted/60 hover:bg-soft focus:bg-soft"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                />
              </label>
            </div>
            )}

            {/* Clean Notion Block Canvas */}
            {previewMode ? (
              <div className="space-y-2.5 py-2">
                {blocks.every((b) => b.type !== "divider" && !b.text.trim()) ? (
                  <p className="text-sm text-muted">Nothing written yet.</p>
                ) : (
                  blocks.map((block, index) => (
                    <BlockPreviewItem
                      key={block.id}
                      block={block}
                      numberIndex={getNumberIndex(blocks, index)}
                      canToggleTodo={canToggleTodo}
                      busy={busy}
                      onToggleTodo={async (blockId, checked) => {
                        setBlocks((prev) =>
                          prev.map((b) => (b.id === blockId ? { ...b, checked } : b))
                        );
                        await onToggleTodo?.(blockId, checked);
                      }}
                    />
                  ))
                )}
              </div>
            ) : (
              <div className="space-y-1 pb-24">
                {blocks.map((block, index) => {
                  const isSlashOpen = slashTargetId === block.id;
                  const numberIndex = getNumberIndex(blocks, index);

                  const textareaStyle =
                    block.type === "heading"
                      ? "text-xl font-bold tracking-tight"
                      : block.type === "subheading"
                      ? "text-base font-semibold"
                      : block.type === "quote"
                      ? "text-sm italic text-muted"
                      : block.type === "code" || block.type === "mermaid" || block.type === "equation"
                      ? "font-mono text-xs"
                      : `text-sm leading-relaxed ${
                          block.type === "todo" && block.checked ? "line-through text-muted" : ""
                        }`;

                  const placeholderText =
                    block.type === "heading"
                      ? "Heading 1"
                      : block.type === "subheading"
                      ? "Heading 2"
                      : block.type === "todo"
                      ? "To-do"
                      : block.type === "bullet" || block.type === "number"
                      ? "List"
                      : block.type === "quote"
                      ? "Quote"
                      : block.type === "callout"
                      ? "Callout..."
                      : block.type === "code"
                      ? "Write code..."
                      : block.type === "mermaid"
                      ? "flowchart LR\n  A --> B"
                      : index === blocks.length - 1
                      ? "Write, or type '/' for commands..."
                      : "Type '/' for commands...";

                  const wrapperClass =
                    block.type === "callout"
                      ? "rounded-lg border border-line/70 bg-soft/80 px-3.5 py-2.5"
                      : block.type === "code" || block.type === "mermaid"
                      ? "rounded-lg border border-line/70 bg-soft/70 px-3.5 py-2.5"
                      : block.type === "quote"
                      ? "border-l-3 border-primary pl-3.5 py-0.5"
                      : block.type === "equation"
                      ? "rounded-lg bg-soft/60 px-3 py-2"
                      : "";

                  return (
                    <div
                      key={block.id}
                      className="group relative flex items-start gap-1 py-0.5"
                    >
                      {/* Hover-only left gutter controls */}
                      <div className="flex w-12 shrink-0 items-center justify-end gap-0.5 pt-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                        <button
                          type="button"
                          disabled={busy || blocks.length >= 50}
                          onClick={() => {
                            const newId = insertBlockAfter(index, "text", "/");
                            if (newId) {
                              setSlashTargetId(newId);
                              setSlashQuery("");
                              setSlashIndex(0);
                            }
                          }}
                          title="Add block below"
                          aria-label="Add block below"
                          className="rounded px-1 text-xs text-muted hover:bg-soft hover:text-ink"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          disabled={index === 0 || busy}
                          onClick={() => moveBlock(index, -1)}
                          title="Move up"
                          aria-label="Move block up"
                          className="rounded px-1 text-[11px] text-muted hover:bg-soft hover:text-ink disabled:opacity-30"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => removeBlockAt(index)}
                          title="Delete block"
                          aria-label="Remove block"
                          className="rounded px-1 text-xs text-muted hover:bg-soft hover:text-danger"
                        >
                          ×
                        </button>
                      </div>

                      {/* Block body */}
                      <div className={`relative min-w-0 flex-1 ${wrapperClass}`}>
                        {block.type === "divider" ? (
                          <div
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === "Backspace" || e.key === "Delete") {
                                e.preventDefault();
                                removeBlockAt(index);
                              } else if (e.key === "Enter") {
                                e.preventDefault();
                                insertBlockAfter(index, "text");
                              }
                            }}
                            className="cursor-pointer py-2 outline-none"
                            aria-label="Divider block"
                          >
                            <hr className="border-t border-line" />
                          </div>
                        ) : (
                          <div className="flex items-start gap-2">
                            {block.type === "todo" && (
                              <input
                                type="checkbox"
                                aria-label={`Checklist item ${index + 1}`}
                                checked={Boolean(block.checked)}
                                disabled={busy}
                                onChange={(e) =>
                                  updateBlock(block.id, { checked: e.target.checked })
                                }
                                className="mt-1 h-4 w-4 shrink-0 accent-primary"
                              />
                            )}
                            {block.type === "bullet" && (
                              <span className="mt-0.5 shrink-0 font-bold text-primary">•</span>
                            )}
                            {block.type === "number" && (
                              <span className="mt-0.5 shrink-0 font-mono text-xs font-bold text-muted">
                                {numberIndex}.
                              </span>
                            )}
                            {block.type === "toggle" && (
                              <span className="mt-0.5 shrink-0 text-xs text-muted">▸</span>
                            )}
                            {block.type === "callout" && (
                              <span className="mt-0.5 shrink-0 font-mono text-xs text-primary">◈</span>
                            )}

                            <div className="min-w-0 flex-1">
                              <textarea
                                ref={(el) => {
                                  if (el) blockRefs.current.set(block.id, el);
                                  else blockRefs.current.delete(block.id);
                                }}
                                rows={1}
                                disabled={busy}
                                aria-label={`Block ${index + 1} (${block.type})`}
                                placeholder={placeholderText}
                                value={block.text}
                                onChange={(e) => {
                                  autoResize(e.target);
                                  handleBlockChange(block, index, e.target.value);
                                }}
                                onKeyDown={(e) => handleBlockKeyDown(e, block, index)}
                                className={`w-full resize-none overflow-hidden bg-transparent outline-none placeholder:text-muted/50 ${textareaStyle}`}
                              />
                              {block.type === "mermaid" && block.text.trim() && (
                                <div className="mt-2 border-t border-line/60 pt-2">
                                  <Diagram source={block.text} />
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Notion Slash Command Popup Menu */}
                        {isSlashOpen && (
                          <div
                            role="listbox"
                            aria-label="Block commands"
                            className="absolute left-0 top-full z-50 mt-1 w-72 overflow-hidden rounded-xl border border-line bg-panel shadow-xl"
                          >
                            <div className="px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
                              Basic blocks
                            </div>
                            <div className="max-h-64 overflow-y-auto px-1.5 pb-1.5">
                              {filteredSlashItems.length === 0 ? (
                                <p className="px-2.5 py-2 text-xs text-muted">No matching blocks</p>
                              ) : (
                                filteredSlashItems.map((item, i) => (
                                  <button
                                    key={item.type}
                                    type="button"
                                    role="option"
                                    aria-selected={i === slashIndex}
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      applySlashType(block, item.type);
                                    }}
                                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                                      i === slashIndex ? "bg-selected text-ink" : "hover:bg-soft"
                                    }`}
                                  >
                                    <span className="flex items-center gap-2.5">
                                      <span className="flex h-6 w-6 items-center justify-center rounded border border-line bg-soft font-mono text-[11px] font-bold">
                                        {item.icon}
                                      </span>
                                      <span>
                                        <span className="block font-semibold">{item.label}</span>
                                        <span className="block text-[10px] text-muted">
                                          {item.desc}
                                        </span>
                                      </span>
                                    </span>
                                    {item.shortcut && (
                                      <span className="font-mono text-[10px] text-muted">
                                        {item.shortcut}
                                      </span>
                                    )}
                                  </button>
                                ))
                              )}
                            </div>
                            <div className="flex items-center justify-between border-t border-line/70 px-3 py-1.5 text-[10px] text-muted">
                              <span>Close menu</span>
                              <span className="font-mono">esc</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Click empty canvas area to focus/continue */}
                <div
                  onClick={() => {
                    const last = blocks[blocks.length - 1];
                    if (!last) return;
                    if (last.type === "divider" || last.text.trim() !== "") {
                      insertBlockAfter(blocks.length - 1, "text");
                    } else {
                      focusBlock(last.id);
                    }
                  }}
                  className="min-h-[120px] cursor-text"
                />
              </div>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}

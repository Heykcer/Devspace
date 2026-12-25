"use client";

import { useEffect, useState } from "react";

export function NotionWorkspace({ category = "docs", heading = "Project Documentation" }) {
  const [docs, setDocs] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [title, setTitle] = useState("");
  const [tags, setTags] = useState("");
  const [content, setContent] = useState("");
  const [search, setSearch] = useState("");
  const [preview, setPreview] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  async function loadDocs() {
    const params = new URLSearchParams({ category, limit: "50", search });
    const res = await fetch(`/api/docs?${params.toString()}`);
    if (!res.ok) return;
    const data = await res.json();
    const list = data.data || [];
    setDocs(list);
    if (list.length > 0 && !activeId) {
      selectDoc(list[0]);
    }
  }

  useEffect(() => {
    loadDocs();
  }, [category, search]);

  function selectDoc(doc) {
    setActiveId(doc.id);
    setTitle(doc.title);
    setTags(doc.tags || "");
    setContent(doc.content || "");
  }

  async function createNew() {
    const res = await fetch("/api/docs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: category === "research" ? "Untitled Research Paper" : "Untitled Document",
        category,
        tags: category === "research" ? "paper,notes" : "spec",
        content: "# Overview\n\nWrite your notes here...\n",
      }),
    });
    if (res.ok) {
      const { data } = await res.json();
      await loadDocs();
      selectDoc(data);
    }
  }

  async function saveDoc() {
    if (!activeId) return;
    const res = await fetch("/api/docs", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: activeId, title, tags, content }),
    });
    if (res.ok) {
      setStatusMsg("Saved");
      setTimeout(() => setStatusMsg(""), 1500);
      loadDocs();
    }
  }

  function exportMarkdown() {
    const blob = new Blob([`# ${title}\n\n${content}`], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "doc"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const activeDoc = docs.find((d) => d.id === activeId);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
      <aside className="rounded-lg border border-zinc-200 bg-white p-3 lg:col-span-1">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">{heading}</h2>
          <button
            type="button"
            onClick={createNew}
            className="rounded bg-zinc-900 px-2 py-1 text-xs font-medium text-white hover:bg-zinc-800"
          >
            + New
          </button>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter pages..."
          className="mt-2 w-full rounded border border-zinc-200 px-2.5 py-1 text-xs focus:border-zinc-900 focus:outline-none"
        />
        <div className="mt-2 space-y-1">
          {docs.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => selectDoc(d)}
              className={`w-full rounded px-2.5 py-1.5 text-left text-xs ${
                d.id === activeId ? "bg-zinc-900 font-medium text-white" : "text-zinc-700 hover:bg-zinc-100"
              }`}
            >
              <div className="truncate">{d.title}</div>
              <div className={`text-[10px] ${d.id === activeId ? "text-zinc-300" : "text-zinc-400"}`}>
                @{d.lastEditedBy}
              </div>
            </button>
          ))}
        </div>
      </aside>

      <section className="rounded-lg border border-zinc-200 bg-white p-4 lg:col-span-3">
        {!activeDoc ? (
          <div className="py-16 text-center text-sm text-zinc-500">
            Select a page or click <strong>+ New</strong> to create one.
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="flex-1 text-lg font-semibold text-zinc-950 focus:outline-none"
              />
              <div className="flex items-center gap-2">
                {statusMsg && <span className="text-xs text-zinc-500">{statusMsg}</span>}
                <button
                  type="button"
                  onClick={() => setPreview((v) => !v)}
                  className="rounded border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
                >
                  {preview ? "Edit" : "Preview"}
                </button>
                <button
                  type="button"
                  onClick={exportMarkdown}
                  className="rounded border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
                >
                  Export .md
                </button>
                <button
                  type="button"
                  onClick={saveDoc}
                  className="rounded bg-zinc-900 px-3 py-1 text-xs font-medium text-white hover:bg-zinc-800"
                >
                  Save
                </button>
              </div>
            </div>

            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="Tags (comma separated)"
              className="w-full rounded border border-zinc-200 px-2.5 py-1 text-xs text-zinc-600 focus:border-zinc-900 focus:outline-none"
            />

            {preview ? (
              <pre className="min-h-[360px] whitespace-pre-wrap rounded border border-zinc-100 bg-zinc-50 p-4 font-sans text-sm leading-relaxed text-zinc-800">
                {content}
              </pre>
            ) : (
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={16}
                className="w-full rounded border border-zinc-200 p-3 font-mono text-sm text-zinc-800 focus:border-zinc-900 focus:outline-none"
                placeholder="Write Markdown..."
              />
            )}
          </div>
        )}
      </section>
    </div>
  );
}

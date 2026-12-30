"use client";

import { useEffect, useState } from "react";

export function LegacyDocuments({ category = "docs", heading = "Project Documentation", onDirtyChange }) {
  const [docs, setDocs] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [title, setTitle] = useState("");
  const [tags, setTags] = useState("");
  const [content, setContent] = useState("");
  const [search, setSearch] = useState("");
  const [preview, setPreview] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [saved, setSaved] = useState(null);
  const dirty = !!saved && (title !== saved.title || tags !== saved.tags || content !== saved.content);
  useEffect(() => { onDirtyChange?.(dirty); }, [dirty, onDirtyChange]);

  async function loadDocs() {
    const params = new URLSearchParams({ category, limit: "50", search });
    const res = await fetch(`/api/docs?${params.toString()}`);
    if (!res.ok) { setStatusMsg(res.status === 401 ? "Sign in to access your documents." : "Could not load documents."); return; }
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
    setSaved({title:doc.title,tags:doc.tags||"",content:doc.content||""});
    setTitle(doc.title);
    setTags(doc.tags || "");
    setContent(doc.content || "");
  }

  async function createNew() {
    if (dirty) { setStatusMsg("Save changes before creating a document."); return; }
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
    } else setStatusMsg("Could not create document. Sign in and retry.");
  }

  async function saveDoc() {
    if (!activeId) return;
    const res = await fetch("/api/docs", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: activeId, title, tags, content }),
    });
    if (res.ok) {
      setSaved({title,tags,content});
      setStatusMsg("Saved");
      setTimeout(() => setStatusMsg(""), 1500);
      loadDocs();
    } else setStatusMsg("Save failed. Your draft is still in the editor.");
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

  const activeDoc = activeId;

  return (
    <div className="knowledge-page space-y-5"><header><p className="ds-eyebrow">Knowledge workspace</p><h1 className="font-semibold mt-2">{heading}</h1><p className="ds-muted mt-1">{category === "research" ? "Organize research notes and reading references." : "Write, organize and export engineering documentation."}</p></header><div className="knowledge-layout grid grid-cols-1 gap-4 lg:grid-cols-4">
      <aside className="knowledge-index rounded-lg border border-line bg-panel p-3 lg:col-span-1">
        <div className="flex items-center justify-between border-b border-line pb-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">{heading}</h2>
          <button
            type="button"
            onClick={createNew}
            className="rounded bg-primary px-2 py-1 text-xs font-medium text-onprimary hover:bg-primary-hover"
          >
            + New
          </button>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Filter pages" placeholder="Filter pages..."
          className="mt-2 w-full rounded border border-line px-2.5 py-1 text-xs focus:border-primary focus:outline-none"
        />
        <div className="mt-2 space-y-1">
          {docs.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => dirty ? setStatusMsg("Save changes before switching documents.") : selectDoc(d)}
              className={`w-full rounded px-2.5 py-1.5 text-left text-xs ${
                d.id === activeId ? "bg-primary font-medium text-onprimary" : "text-ink hover:bg-soft"
              }`}
            >
              <div className="truncate">{d.title}</div>
              <div className={`text-[10px] ${d.id === activeId ? "text-onprimary" : "text-muted"}`}>
                @{d.lastEditedBy}
              </div>
            </button>
          ))}
        </div>
      </aside>

      <section className="knowledge-editor rounded-lg border border-line bg-panel p-4 lg:col-span-3">
        {statusMsg && <p role="status" className="ds-muted mb-3">{statusMsg}</p>}
        {!activeDoc ? (
          <div className="knowledge-empty text-center text-sm text-muted">
            <span className="empty-mark" aria-hidden="true">¶</span><h2 className="text-lg font-semibold text-ink mb-2">Your writing space</h2>Select a page or click <strong>+ New</strong> to create one.
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                aria-label="Document title" className="flex-1 text-lg font-semibold text-ink focus:outline-none"
              />
              <div className="flex items-center gap-2">
                {statusMsg && <span className="text-xs text-muted">{statusMsg}</span>}
                <button
                  type="button"
                  onClick={() => setPreview((v) => !v)}
                  className="rounded border border-line px-2.5 py-1 text-xs font-medium text-ink hover:bg-soft"
                >
                  {preview ? "Edit" : "Preview"}
                </button>
                <button
                  type="button"
                  onClick={exportMarkdown}
                  className="rounded border border-line px-2.5 py-1 text-xs font-medium text-ink hover:bg-soft"
                >
                  Export .md
                </button>
                <button type="button" disabled={!dirty} onClick={()=>{if(saved&&window.confirm("Discard unsaved changes?")){setTitle(saved.title);setTags(saved.tags);setContent(saved.content);}}}>Discard changes</button>
                <button
                  type="button"
                  onClick={saveDoc}
                  className="rounded bg-primary px-3 py-1 text-xs font-medium text-onprimary hover:bg-primary-hover"
                >
                  Save
                </button>
              </div>
            </div>

            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              aria-label="Document tags" placeholder="Tags (comma separated)"
              className="w-full rounded border border-line px-2.5 py-1 text-xs text-muted focus:border-primary focus:outline-none"
            />

            {preview ? (
              <pre className="min-h-[360px] whitespace-pre-wrap rounded border border-line bg-canvas p-4 font-sans text-sm leading-relaxed text-ink">
                {content}
              </pre>
            ) : (
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={16}
                className="w-full rounded border border-line p-3 font-mono text-sm text-ink focus:border-primary focus:outline-none"
                aria-label="Document content" placeholder="Write Markdown..."
              />
            )}
          </div>
        )}
      </section>
    </div></div>
  );
}

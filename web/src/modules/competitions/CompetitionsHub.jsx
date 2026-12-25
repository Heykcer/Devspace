"use client";

import { useEffect, useState } from "react";

const CPP_TEMPLATE = `#include <bits/stdc++.h>
using namespace std;

void solve() {
    // TODO
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t = 1;
    // cin >> t;
    while (t--) solve();
    return 0;
}`;

const PY_TEMPLATE = `import sys

def solve():
    data = sys.stdin.read().split()
    if not data:
        return

if __name__ == "__main__":
    solve()`;

export function CompetitionsHub() {
  const [problems, setProblems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState("");
  const [platformFilter, setPlatformFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState("ICPC");
  const [topic, setTopic] = useState("DP");
  const [difficulty, setDifficulty] = useState("Medium");
  const [url, setUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [copied, setCopied] = useState("");
  const [error, setError] = useState("");

  async function loadProblems(page = 1) {
    const params = new URLSearchParams({
      page: String(page),
      limit: "15",
      search,
      platform: platformFilter,
      status: statusFilter,
    });
    const res = await fetch(`/api/problems?${params.toString()}`);
    if (res.status === 401) {
      setError("Sign in to track your ICPC / IICPC problems.");
      return;
    }
    if (!res.ok) { setError("Could not load problems"); return; }
    setError("");
    const data = await res.json();
    setProblems(data.data || []);
    setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
  }

  useEffect(() => {
    loadProblems(1);
  }, [search, platformFilter, statusFilter]);

  async function handleAdd(e) {
    e.preventDefault();
    if (!title.trim()) return;
    const res = await fetch("/api/problems", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, platform, topic, difficulty, url, notes, status: "Todo" }),
    });
    if (res.ok) {
      setTitle(""); setUrl(""); setNotes("");
      loadProblems(1);
    } else setError((await res.json()).error || "Could not save problem");
  }

  async function updateStatus(id, status) {
    await fetch("/api/problems", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    loadProblems(pagination.page);
  }

  function copyTemplate(name, text) {
    navigator.clipboard.writeText(text);
    setCopied(name);
    setTimeout(() => setCopied(""), 1500);
  }

  return (
    <div className="space-y-6 arena-page">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
        <div>
          <h1 className="text-xl font-semibold text-ink">ICPC & IICPC Preparation</h1>
          <p className="text-xs text-muted">Problem tracker, templates, and complexity reference.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => copyTemplate("cpp", CPP_TEMPLATE)}
            className="rounded-md border border-line bg-panel px-3 py-1.5 text-xs font-medium text-ink hover:bg-soft"
          >
            {copied === "cpp" ? "Copied C++20" : "Copy C++20 Template"}
          </button>
          <button
            type="button"
            onClick={() => copyTemplate("py", PY_TEMPLATE)}
            className="rounded-md border border-line bg-panel px-3 py-1.5 text-xs font-medium text-ink hover:bg-soft"
          >
            {copied === "py" ? "Copied Python" : "Copy Python Template"}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-line bg-panel p-4 text-sm text-ink">{error}</div>
      )}

      <form onSubmit={handleAdd} className="grid grid-cols-1 gap-2 rounded-lg border border-line bg-panel p-4 sm:grid-cols-6">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="Problem title" placeholder="Problem title (e.g. ICPC 2024 Regional - K)"
          className="rounded-md border border-inputline px-3 py-1.5 text-sm sm:col-span-2 focus:border-primary focus:outline-none"
        />
        <select aria-label="Platform" value={platform} onChange={(e) => setPlatform(e.target.value)} className="rounded-md border border-inputline bg-panel px-2.5 py-1.5 text-sm">
          <option>ICPC</option>
          <option>IICPC</option>
          <option>Codeforces</option>
          <option>AtCoder</option>
          <option>CSES</option>
          <option>LeetCode</option>
          <option>Kattis</option>
        </select>
        <select aria-label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)} className="rounded-md border border-inputline bg-panel px-2.5 py-1.5 text-sm">
          <option>DP</option>
          <option>Graphs</option>
          <option>Trees</option>
          <option>Number Theory</option>
          <option>Strings</option>
          <option>Greedy</option>
          <option>Arrays</option>
          <option>Binary Search</option>
          <option>Geometry</option>
        </select>
        <select aria-label="Difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="rounded-md border border-inputline bg-panel px-2.5 py-1.5 text-sm">
          <option>Easy</option>
          <option>Medium</option>
          <option>Hard</option>
        </select>
        <button type="submit" className="rounded-md bg-primary px-4 py-1.5 text-sm font-medium text-onprimary hover:bg-primary-hover">
          Add Problem
        </button>
        <input className="ds-field sm:col-span-3" type="url" value={url} onChange={e=>setUrl(e.target.value)} placeholder="Problem URL (optional)" aria-label="Problem URL"/>
        <input className="ds-field sm:col-span-3" value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Approach or mistake notes" aria-label="Problem notes"/>
      </form>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search problems" placeholder="Search problems..."
          className="w-64 rounded-md border border-inputline bg-panel px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
        />
        <select aria-label="Filter platform" value={platformFilter} onChange={(e) => setPlatformFilter(e.target.value)} className="rounded-md border border-inputline bg-panel px-2.5 py-1.5 text-sm">
          <option value="All">All Platforms</option>
          <option>ICPC</option>
          <option>IICPC</option>
          <option>Codeforces</option>
          <option>AtCoder</option>
          <option>CSES</option>
          <option>LeetCode</option>
          <option>Kattis</option>
        </select>
        <select aria-label="Filter status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-md border border-inputline bg-panel px-2.5 py-1.5 text-sm">
          <option value="All">All Statuses</option>
          <option>Todo</option>
          <option>Attempted</option>
          <option>Solved</option>
          <option>Upsolved</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-lg border border-line bg-panel">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line bg-canvas text-xs uppercase text-muted">
            <tr>
              <th className="px-4 py-2.5">Problem</th>
              <th className="px-4 py-2.5">Platform</th>
              <th className="px-4 py-2.5">Topic</th>
              <th className="px-4 py-2.5">Difficulty</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {problems.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-xs text-muted">
                  No problems found. Add one above to start tracking.
                </td>
              </tr>
            ) : (
              problems.map((p) => (
                <tr key={p.id} className="hover:bg-canvas">
                  <td className="px-4 py-2.5 font-medium text-ink">{p.title}{/^https?:\/\//i.test(p.url || "") && <a className="ml-2 underline" href={p.url} target="_blank" rel="noreferrer">Open</a>}{p.notes && <p className="ds-muted whitespace-pre-wrap">{p.notes}</p>}</td>
                  <td className="px-4 py-2.5 text-muted">{p.platform}</td>
                  <td className="px-4 py-2.5 text-muted">{p.topic}</td>
                  <td className="px-4 py-2.5 text-muted">{p.difficulty}</td>
                  <td className="px-4 py-2.5">
                    <select
                      aria-label={`Status for ${p.title}`} value={p.status}
                      onChange={(e) => updateStatus(p.id, e.target.value)}
                      className="rounded border border-inputline bg-panel px-2 py-1 text-xs font-medium"
                    >
                      <option>Todo</option>
                      <option>Attempted</option>
                      <option>Solved</option>
                      <option>Upsolved</option>
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-xs text-muted">
        <span>
          Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={!pagination.hasPrev}
            onClick={() => loadProblems(pagination.page - 1)}
            className="rounded border border-line bg-panel px-2.5 py-1 disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={!pagination.hasNext}
            onClick={() => loadProblems(pagination.page + 1)}
            className="rounded border border-line bg-panel px-2.5 py-1 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

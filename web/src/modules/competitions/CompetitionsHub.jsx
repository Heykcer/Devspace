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
      body: JSON.stringify({ title, platform, topic, difficulty, status: "Todo" }),
    });
    if (res.ok) {
      setTitle("");
      loadProblems(1);
    }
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-4">
        <div>
          <h1 className="text-xl font-semibold text-zinc-950">ICPC & IICPC Preparation</h1>
          <p className="text-xs text-zinc-500">Problem tracker, templates, and complexity reference.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => copyTemplate("cpp", CPP_TEMPLATE)}
            className="rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100"
          >
            {copied === "cpp" ? "Copied C++20" : "Copy C++20 Template"}
          </button>
          <button
            type="button"
            onClick={() => copyTemplate("py", PY_TEMPLATE)}
            className="rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100"
          >
            {copied === "py" ? "Copied Python" : "Copy Python Template"}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-zinc-200 bg-white p-4 text-sm text-zinc-700">{error}</div>
      )}

      <form onSubmit={handleAdd} className="grid grid-cols-1 gap-2 rounded-lg border border-zinc-200 bg-white p-4 sm:grid-cols-6">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Problem title (e.g. ICPC 2024 Regional - K)"
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm sm:col-span-2 focus:border-zinc-900 focus:outline-none"
        />
        <select value={platform} onChange={(e) => setPlatform(e.target.value)} className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-sm">
          <option>ICPC</option>
          <option>IICPC</option>
          <option>Codeforces</option>
          <option>AtCoder</option>
        </select>
        <select value={topic} onChange={(e) => setTopic(e.target.value)} className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-sm">
          <option>DP</option>
          <option>Graphs</option>
          <option>Trees</option>
          <option>Number Theory</option>
          <option>Strings</option>
          <option>Greedy</option>
        </select>
        <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-sm">
          <option>Easy</option>
          <option>Medium</option>
          <option>Hard</option>
        </select>
        <button type="submit" className="rounded-md bg-zinc-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-zinc-800">
          Add Problem
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search problems..."
          className="w-64 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm focus:border-zinc-900 focus:outline-none"
        />
        <select value={platformFilter} onChange={(e) => setPlatformFilter(e.target.value)} className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-sm">
          <option value="All">All Platforms</option>
          <option>ICPC</option>
          <option>IICPC</option>
          <option>Codeforces</option>
          <option>AtCoder</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-sm">
          <option value="All">All Statuses</option>
          <option>Todo</option>
          <option>Attempted</option>
          <option>Solved</option>
          <option>Upsolved</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-2.5">Problem</th>
              <th className="px-4 py-2.5">Platform</th>
              <th className="px-4 py-2.5">Topic</th>
              <th className="px-4 py-2.5">Difficulty</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {problems.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-xs text-zinc-500">
                  No problems found. Add one above to start tracking.
                </td>
              </tr>
            ) : (
              problems.map((p) => (
                <tr key={p.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-2.5 font-medium text-zinc-900">{p.title}</td>
                  <td className="px-4 py-2.5 text-zinc-600">{p.platform}</td>
                  <td className="px-4 py-2.5 text-zinc-600">{p.topic}</td>
                  <td className="px-4 py-2.5 text-zinc-600">{p.difficulty}</td>
                  <td className="px-4 py-2.5">
                    <select
                      value={p.status}
                      onChange={(e) => updateStatus(p.id, e.target.value)}
                      className="rounded border border-zinc-300 bg-white px-2 py-1 text-xs font-medium"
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

      <div className="flex items-center justify-between text-xs text-zinc-500">
        <span>
          Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={!pagination.hasPrev}
            onClick={() => loadProblems(pagination.page - 1)}
            className="rounded border border-zinc-200 bg-white px-2.5 py-1 disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={!pagination.hasNext}
            onClick={() => loadProblems(pagination.page + 1)}
            className="rounded border border-zinc-200 bg-white px-2.5 py-1 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";

export function PlannerHub() {
  const [schedules, setSchedules] = useState([]);
  const [plans, setPlans] = useState([]);
  const [schedTitle, setSchedTitle] = useState("");
  const [schedDate, setSchedDate] = useState("");
  const [schedCat, setSchedCat] = useState("Contest");
  const [planTitle, setPlanTitle] = useState("");
  const [milestonesText, setMilestonesText] = useState("");

  async function loadPlanner() {
    const res = await fetch("/api/planner");
    if (!res.ok) return;
    const data = await res.json();
    setSchedules(data.schedules || []);
    setPlans(data.plans || []);
  }

  useEffect(() => {
    loadPlanner();
  }, []);

  async function createSchedule(e) {
    e.preventDefault();
    if (!schedTitle.trim() || !schedDate) return;
    const res = await fetch("/api/planner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "schedule", title: schedTitle, scheduledAt: schedDate, category: schedCat }),
    });
    if (res.ok) {
      setSchedTitle("");
      setSchedDate("");
      loadPlanner();
    }
  }

  async function createPlan(e) {
    e.preventDefault();
    if (!planTitle.trim()) return;
    const milestones = milestonesText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await fetch("/api/planner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "plan", title: planTitle, milestones }),
    });
    if (res.ok) {
      setPlanTitle("");
      setMilestonesText("");
      loadPlanner();
    }
  }

  async function toggleMilestone(planId, milestoneId) {
    await fetch("/api/planner", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId, milestoneId }),
    });
    loadPlanner();
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <h1 className="text-xl font-semibold text-zinc-950">Schedule & Plan Tracker</h1>
        <p className="text-xs text-zinc-500">Create contest/project schedules, structured plans, and track milestones.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-zinc-900">Schedule Creator</h2>
          <form onSubmit={createSchedule} className="space-y-2">
            <input
              type="text"
              value={schedTitle}
              onChange={(e) => setSchedTitle(e.target.value)}
              placeholder="Event title (e.g. ICPC Mock Contest #4)"
              className="w-full rounded border border-zinc-300 px-3 py-1.5 text-sm"
            />
            <div className="flex gap-2">
              <input
                type="datetime-local"
                value={schedDate}
                onChange={(e) => setSchedDate(e.target.value)}
                className="flex-1 rounded border border-zinc-300 px-3 py-1.5 text-sm"
              />
              <select value={schedCat} onChange={(e) => setSchedCat(e.target.value)} className="rounded border border-zinc-300 bg-white px-2.5 py-1.5 text-sm">
                <option>Contest</option>
                <option>Hackathon</option>
                <option>Client</option>
                <option>Research</option>
              </select>
              <button type="submit" className="rounded bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white">
                Add
              </button>
            </div>
          </form>

          <div className="space-y-2 pt-2">
            {schedules.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded border border-zinc-100 bg-zinc-50 px-3 py-2 text-xs">
                <div>
                  <span className="font-medium text-zinc-900">{s.title}</span>
                  <span className="ml-2 text-zinc-500">({s.category})</span>
                </div>
                <span className="font-mono text-zinc-600">{new Date(s.scheduledAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4 rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-zinc-900">Plan Creator & Tracker</h2>
          <form onSubmit={createPlan} className="space-y-2">
            <input
              type="text"
              value={planTitle}
              onChange={(e) => setPlanTitle(e.target.value)}
              placeholder="Plan title (e.g. DP & Graph Mastery)"
              className="w-full rounded border border-zinc-300 px-3 py-1.5 text-sm"
            />
            <textarea
              value={milestonesText}
              onChange={(e) => setMilestonesText(e.target.value)}
              rows={3}
              placeholder="Milestones (one per line)"
              className="w-full rounded border border-zinc-300 px-3 py-1.5 text-xs"
            />
            <button type="submit" className="rounded bg-zinc-900 px-4 py-1.5 text-sm font-medium text-white">
              Create Plan
            </button>
          </form>

          <div className="space-y-3 pt-2">
            {plans.map((p) => (
              <div key={p.id} className="rounded border border-zinc-200 p-3">
                <div className="flex items-center justify-between text-sm font-medium">
                  <span>{p.title}</span>
                  <span className="font-mono text-xs text-zinc-600">{p.progress}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                  <div className="h-full bg-zinc-900 transition-all" style={{ width: `${p.progress}%` }} />
                </div>
                <div className="mt-2 space-y-1">
                  {(p.milestones || []).map((m) => (
                    <label key={m.id} className="flex items-center gap-2 text-xs text-zinc-700">
                      <input
                        type="checkbox"
                        checked={m.done}
                        onChange={() => toggleMilestone(p.id, m.id)}
                      />
                      <span className={m.done ? "line-through text-zinc-400" : ""}>{m.text}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

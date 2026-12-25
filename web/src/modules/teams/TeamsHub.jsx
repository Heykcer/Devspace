"use client";

import { useEffect, useState } from "react";

export function TeamsHub() {
  const [teams, setTeams] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [activity, setActivity] = useState([]);
  const [teamName, setTeamName] = useState("");
  const [track, setTrack] = useState("ICPC");

  async function loadAll() {
    const [tRes, aRes] = await Promise.all([
      fetch("/api/teams"),
      fetch("/api/activity?limit=15"),
    ]);
    if (tRes.ok) {
      const td = await tRes.json();
      setTeams(td.teams || []);
      setLeaderboard(td.leaderboard || []);
    }
    if (aRes.ok) {
      const ad = await aRes.json();
      setActivity(ad.data || []);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function createTeam(e) {
    e.preventDefault();
    if (!teamName.trim()) return;
    const res = await fetch("/api/teams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: teamName, track }),
    });
    if (res.ok) {
      setTeamName("");
      loadAll();
    }
  }

  async function joinTeam(teamId) {
    await fetch("/api/teams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "join", teamId }),
    });
    loadAll();
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <h1 className="text-xl font-semibold text-zinc-950">Teams, Leaderboard & Activity</h1>
        <p className="text-xs text-zinc-500">Form ICPC/IICPC or hackathon squads and track member contributions.</p>
      </div>

      <form onSubmit={createTeam} className="flex flex-wrap gap-2 rounded-lg border border-zinc-200 bg-white p-4">
        <input
          type="text"
          value={teamName}
          onChange={(e) => setTeamName(e.target.value)}
          placeholder="New team name"
          className="flex-1 rounded-md border border-zinc-300 px-3 py-1.5 text-sm focus:border-zinc-900 focus:outline-none"
        />
        <select value={track} onChange={(e) => setTrack(e.target.value)} className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm">
          <option>ICPC</option>
          <option>IICPC</option>
          <option>Hackathon</option>
          <option>Client Project</option>
          <option>Research</option>
        </select>
        <button type="submit" className="rounded-md bg-zinc-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-zinc-800">
          Create Team
        </button>
      </form>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <h2 className="text-sm font-semibold text-zinc-900">Team Standings</h2>
          {teams.length === 0 ? (
            <div className="rounded-lg border border-zinc-200 bg-white p-6 text-center text-xs text-zinc-500">
              No teams formed yet.
            </div>
          ) : (
            teams.map((t, idx) => (
              <div key={t.id} className="rounded-lg border border-zinc-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="mr-2 font-mono text-xs text-zinc-400">#{idx + 1}</span>
                    <span className="font-semibold text-zinc-950">{t.name}</span>
                    <span className="ml-2 rounded border border-zinc-200 px-1.5 py-0.5 text-[10px] text-zinc-600">
                      {t.track}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-semibold text-zinc-800">{t.totalScore} pts</span>
                    <button
                      type="button"
                      onClick={() => joinTeam(t.id)}
                      className="rounded border border-zinc-200 px-2.5 py-1 text-xs font-medium hover:bg-zinc-100"
                    >
                      Join
                    </button>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(t.members || []).map((m) => (
                    <span key={m.id} className="rounded bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700">
                      @{m.username} ({m.score})
                    </span>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-lg border border-zinc-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-semibold text-zinc-900">Member Leaderboard</h2>
            <div className="space-y-2">
              {leaderboard.map((u, i) => (
                <div key={u.id} className="flex items-center justify-between text-xs">
                  <span>
                    <span className="mr-2 font-mono text-zinc-400">{i + 1}.</span>
                    <span className="font-medium text-zinc-900">@{u.username}</span>
                  </span>
                  <span className="font-mono font-semibold text-zinc-700">{u.score} pts</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-zinc-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-semibold text-zinc-900">Recent Changes</h2>
            <div className="space-y-2">
              {activity.map((a) => (
                <div key={a.id} className="border-b border-zinc-100 pb-1.5 text-xs last:border-0">
                  <span className="font-medium text-zinc-900">@{a.username}</span>{" "}
                  <span className="text-zinc-500">{a.action}</span>{" "}
                  <span className="text-zinc-700">{a.target}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

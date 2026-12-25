"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export function TeamsHub() {
  const [error,setError]=useState("");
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
    } else setError((await res.json()).error || "Could not create team");
  }

  async function joinTeam(teamId) {
    const username = window.prompt("Username to add to your team");
    if (!username) return;
    const res = await fetch("/api/teams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "invite", teamId, username }),
    });
    if (!res.ok) setError((await res.json()).error || "Could not add member"); else setError("");
    loadAll();
  }

  async function leave(teamId,userId){
    if(!window.confirm(userId?"Remove this member?":"Leave this team? Ownership passes to another member if necessary."))return;
    const r=await fetch("/api/teams",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:userId?"remove":"leave",teamId,userId})});
    if(!r.ok)setError((await r.json()).error||"Unable to update team");else{setError("");loadAll();}
  }
  return (
    <div className="space-y-6 teams-page">
      <div className="border-b border-line pb-4">
        <h1 className="text-xl font-semibold text-ink">Teams, Leaderboard & Activity</h1>
        <p className="text-xs text-muted">Form ICPC/IICPC or hackathon squads and track member contributions.</p>
      </div>

      <p className="ds-muted text-sm">ICPC training rosters support up to three current students reporting the same institution. <Link href="/profile" className="underline">Complete your education profile</Link>. Official eligibility and coach registration must be checked separately.</p>
      {error&&<p role="alert" className="text-danger">{error}</p>}
      <form onSubmit={createTeam} className="flex flex-wrap gap-2 rounded-lg border border-line bg-panel p-4">
        <input
          type="text"
          value={teamName}
          onChange={(e) => setTeamName(e.target.value)}
          placeholder="New team name"
          className="flex-1 rounded-md border border-inputline px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
        />
        <select value={track} onChange={(e) => setTrack(e.target.value)} className="rounded-md border border-inputline bg-panel px-3 py-1.5 text-sm">
          <option>ICPC</option>
          <option>IICPC</option>
          <option>Hackathon</option>
          <option>Client Project</option>
          <option>Research</option>
        </select>
        <button type="submit" className="rounded-md bg-primary px-4 py-1.5 text-sm font-medium text-onprimary hover:bg-primary-hover">
          Create Team
        </button>
      </form>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <h2 className="text-sm font-semibold text-ink">Team Standings</h2>
          {teams.length === 0 ? (
            <div className="rounded-lg border border-line bg-panel p-6 text-center text-xs text-muted">
              No teams formed yet.
            </div>
          ) : (
            teams.map((t, idx) => (
              <div key={t.id} className="rounded-lg border border-line bg-panel p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="mr-2 font-mono text-xs text-muted">#{idx + 1}</span>
                    <span className="font-semibold text-ink">{t.name}</span>
                    <span className="ml-2 rounded border border-line px-1.5 py-0.5 text-[10px] text-muted">
                      {t.track}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-semibold text-ink">{t.totalScore} solved</span>
                    {t.canManage && <button
                      type="button"
                      onClick={() => joinTeam(t.id)}
                      className="rounded border border-line px-2.5 py-1 text-xs font-medium hover:bg-soft"
                    >
                      Add member
                    </button>}
                  </div>
                </div>
                {t.track==="ICPC"&&<p className="mt-2 text-xs text-muted">{t.members.length}/3 contestants · {t.rosterIssue|| (t.rosterComplete?"Self-reported roster matches":"Roster incomplete")} · Not officially verified</p>}
                <button className="small-action" onClick={()=>leave(t.id)}>Leave team</button>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(t.members || []).map((m) => (
                    <span key={m.id} className="rounded bg-soft px-2 py-0.5 text-xs text-ink">
                      @{m.username} ({m.score}) {t.canManage&&m.id!==t.createdBy&&<button className="ml-1 underline" onClick={()=>leave(t.id,m.id)}>Remove</button>}
                    </span>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-lg border border-line bg-panel p-4">
            <h2 className="mb-3 text-sm font-semibold text-ink">Member Leaderboard</h2>
            <div className="space-y-2">
              {leaderboard.map((u, i) => (
                <div key={u.id} className="flex items-center justify-between text-xs">
                  <span>
                    <span className="mr-2 font-mono text-muted">{i + 1}.</span>
                    <span className="font-medium text-ink">@{u.username}</span>
                  </span>
                  <span className="font-mono font-semibold text-ink">{u.score} solved</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-line bg-panel p-4">
            <h2 className="mb-3 text-sm font-semibold text-ink">Recent Changes</h2>
            <div className="space-y-2">
              {activity.map((a) => (
                <div key={a.id} className="border-b border-line pb-1.5 text-xs last:border-0">
                  <span className="font-medium text-ink">@{a.username}</span>{" "}
                  <span className="text-muted">{a.action}</span>{" "}
                  <span className="text-ink">{a.target}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";

const SNIPPETS = {
  cpp: `for (int i = 0; i < n; ++i) { dp[i + 1] = min(dp[i + 1], dp[i] + cost[i]); }`,
  python: `def bfs(start, adj): q = deque([start]); seen = {start}; return len(seen)`,
  js: `const paginate = (items, page = 1, limit = 20) => items.slice((page - 1) * limit, page * limit);`,
  prose: `Consistent deliberate practice on dynamic programming and graph theory builds speed under contest pressure.`,
};

export function TypingPractice() {
  const [mode, setMode] = useState("cpp");
  const [input, setInput] = useState("");
  const [startedAt, setStartedAt] = useState(null);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [bestWpm, setBestWpm] = useState(0);
  const [sessions, setSessions] = useState([]);

  const target = SNIPPETS[mode];

  async function loadHistory() {
    const res = await fetch("/api/typing");
    if (!res.ok) return;
    const data = await res.json();
    setBestWpm(data.bestWpm || 0);
    setSessions(data.sessions || []);
  }

  useEffect(() => {
    loadHistory();
  }, []);

  function reset(newMode = mode) {
    setMode(newMode);
    setInput("");
    setStartedAt(null);
    setWpm(0);
    setAccuracy(100);
  }

  async function handleChange(val) {
    if (!startedAt && val.length > 0) {
      setStartedAt(Date.now());
    }
    if (input.length >= target.length) return;
    val = val.slice(0, target.length);
    setInput(val);

    let correct = 0;
    for (let i = 0; i < val.length; i++) {
      if (val[i] === target[i]) correct++;
    }
    const acc = val.length > 0 ? Math.round((correct / val.length) * 100) : 100;
    setAccuracy(acc);

    const elapsedMin = startedAt ? Math.max((Date.now() - startedAt) / 60000, 0.01) : 0.01;
    const currentWpm = Math.min(400, Math.round(correct / 5 / elapsedMin));
    setWpm(currentWpm);

    if (val.length >= target.length) {
      await fetch("/api/typing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, wpm: currentWpm, accuracy: acc }),
      });
      loadHistory();
    }
  }

  return (
    <div className="space-y-6 typing-page">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
        <div>
          <h1 className="text-xl font-semibold text-ink">Typing Practice</h1>
          <p className="text-xs text-muted">Code & prose speed practice. Best: {bestWpm} WPM</p>
        </div>
        <div className="flex gap-2">
          {Object.keys(SNIPPETS).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => reset(m)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium uppercase ${
                mode === m ? "bg-primary text-onprimary" : "border border-line bg-panel text-ink"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="typing-studio rounded-lg border border-line bg-panel p-5 space-y-4">
        <div className="typing-metrics flex gap-6 font-mono text-sm">
          <span>WPM: <strong>{wpm}</strong></span>
          <span>Accuracy: <strong>{accuracy}%</strong></span>
        </div>

        <div className="typing-target rounded border border-line bg-canvas p-4 font-mono text-sm leading-relaxed">
          {target.split("").map((ch, i) => {
            let cls = "text-muted";
            if (i < input.length) {
              cls = input[i] === ch ? "text-ink" : "bg-danger-soft text-danger";
            }
            return (
              <span key={i} className={cls+(i===input.length?" typing-caret":"")}>
                {ch}
              </span>
            );
          })}
        </div>

        <textarea
          value={input}
          disabled={input.length >= target.length}
          onPaste={(e) => e.preventDefault()}
          aria-label="Type the displayed code"
          onChange={(e) => handleChange(e.target.value)}
          rows={3}
          placeholder="Start typing here..."
          className="w-full rounded-md border border-inputline p-3 font-mono text-sm focus:border-primary focus:outline-none"
        />

        <button
          type="button"
          onClick={() => reset(mode)}
          className="rounded border border-line px-3 py-1.5 text-xs font-medium text-ink hover:bg-soft"
        >
          Reset
        </button>
      </div>

      <div className="rounded-lg border border-line bg-panel p-4">
        <h2 className="mb-2 text-sm font-semibold text-ink">Recent Sessions</h2>
        <div className="space-y-1.5 text-xs text-muted">
          {sessions.length === 0 ? (
            <p>No completed sessions yet.</p>
          ) : (
            sessions.map((s) => (
              <div key={s.id} className="flex justify-between border-b border-line py-1 last:border-0">
                <span className="font-mono uppercase">{s.mode}</span>
                <span className="font-mono">{s.wpm} WPM · {s.accuracy}%</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

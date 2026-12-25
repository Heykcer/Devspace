"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function RegisterPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, displayName, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed");
      } else {
        router.push("/");
        router.refresh();
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-panel mx-auto rounded-lg border border-line bg-panel p-6">
      <p className="ds-eyebrow mb-3">DevSpace account</p><h1 className="text-lg font-semibold text-ink">Create DevSpace Profile</h1>
      <p className="mt-1 text-xs text-muted">Set up your username for teams, docs, and CP tracking.</p>

      {error && (
        <div role="alert" className="mt-4 rounded-md border border-danger bg-danger-soft px-3 py-2 text-xs text-danger">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <div>
          <label className="block text-xs font-medium text-ink">Username</label>
          <input
            type="text"
            aria-label="Username" autoComplete="username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="alphanumeric, _ or -"
            className="mt-1 w-full rounded-md border border-inputline px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-ink">Display Name</label>
          <input
            type="text"
            aria-label="Display name" autoComplete="name" value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Your name"
            className="mt-1 w-full rounded-md border border-inputline px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-ink">Password</label>
          <input
            type="password" aria-label="Password" autoComplete="new-password"
            required
            minLength={8} maxLength={256}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-md border border-inputline px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-primary py-2 text-sm font-medium text-onprimary hover:bg-primary-hover disabled:opacity-50"
        >
          {loading ? "Creating..." : "Create profile"}
        </button>
      </form>

      <p className="mt-4 text-center text-xs text-muted">
        Already registered?{" "}
        <Link href="/login" className="font-medium text-ink underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}

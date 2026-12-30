"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed");
      } else {
        router.push(data.user?.profile ? "/" : "/profile");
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
      <p className="ds-eyebrow mb-3">CodeKaisen account</p><h1 className="text-lg font-semibold text-ink">Sign in to CodeKaisen</h1>
      <p className="mt-1 text-xs text-muted">Use your email or username and password.</p>

      {error && (
        <div role="alert" className="mt-4 rounded-md border border-danger bg-danger-soft px-3 py-2 text-xs text-danger">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <div>
          <label htmlFor="login-username" className="block text-xs font-medium text-ink">Email or username</label>
          <input
            id="login-username"
            name="username"
            type="text"
            aria-label="Email or username" autoComplete="username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Email or username"
            className="mt-1 w-full rounded-md border border-inputline px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="login-password" className="block text-xs font-medium text-ink">Password</label>
          <input
            id="login-password"
            name="password"
            type="password" aria-label="Password" autoComplete="current-password"
            required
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
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <Link href="/account-security" className="mt-4 block text-center text-sm underline">Forgot password?</Link>
      <p className="mt-4 text-center text-xs text-muted">
        No profile yet?{" "}
        <Link href="/register" className="font-medium text-ink underline">
          Create profile
        </Link>
      </p>
    </div>
  );
}

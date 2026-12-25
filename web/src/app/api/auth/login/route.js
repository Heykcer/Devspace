import { NextResponse } from "next/server";
import { ensureDbReady, User } from "@/core/models/index.js";
import { verifyPassword, signSessionToken, sessionCookieOptions } from "@/core/auth.js";
import { checkRateLimit, rateLimitResponse } from "@/core/rate-limit.js";

export async function POST(request) {
  const rl = checkRateLimit(request, { keyPrefix: "auth:login", limit: 15, windowMs: 60_000 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  try {
    const body = await request.json();
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!username || !password || password.length > 256) {
      return NextResponse.json({ error: "Username and password are required." }, { status: 400 });
    }

    await ensureDbReady();
    const user = await User.findOne({ where: { username } });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
    }

    const token = signSessionToken({ id: user.id, username: user.username, displayName: user.displayName });
    const res = NextResponse.json({
      user: { id: user.id, username: user.username, displayName: user.displayName, role: user.role, score: user.score },
    });
    res.cookies.set(sessionCookieOptions(token));
    return res;
  } catch {
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}

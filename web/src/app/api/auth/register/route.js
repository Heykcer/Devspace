import { NextResponse } from "next/server";
import { ensureDbReady, User, ActivityLog, Notification } from "@/core/models/index.js";
import { hashPassword, signSessionToken, sessionCookieOptions } from "@/core/auth.js";
import { checkRateLimit, rateLimitResponse } from "@/core/rate-limit.js";

export async function POST(request) {
  const rl = checkRateLimit(request, { keyPrefix: "auth:register", limit: 15, windowMs: 60_000 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  try {
    const body = await request.json();
    const username = String(body.username || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    const displayName = String(body.displayName || username).trim().slice(0, 80);
    const password = String(body.password || "");
    const role = String(body.role || "Member").trim().slice(0, 40);

    if (username.length < 3 || username.length > 40) {
      return NextResponse.json({ error: "Username must be 3-40 alphanumeric characters." }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    }

    await ensureDbReady();
    const existing = await User.findOne({ where: { username } });
    if (existing) {
      return NextResponse.json({ error: "Username is already taken." }, { status: 409 });
    }

    const user = await User.create({
      username,
      displayName: displayName || username,
      passwordHash: hashPassword(password),
      role,
    });

    await ActivityLog.create({
      userId: user.id,
      username: user.username,
      action: "account.created",
      target: user.displayName,
    });

    await Notification.create({
      userId: user.id,
      title: "Welcome to DevSpace",
      message: `Profile @${user.username} is ready. Join a team or start solving.`,
    });

    const token = signSessionToken({ id: user.id, username: user.username, displayName: user.displayName });
    const res = NextResponse.json(
      { user: { id: user.id, username: user.username, displayName: user.displayName, role: user.role, score: user.score } },
      { status: 201 }
    );
    res.cookies.set(sessionCookieOptions(token));
    return res;
  } catch (err) {
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}

import {requestOriginAllowed} from '@/core/request-origin.mjs';
import {credentialVersion,DUMMY_PASSWORD_HASH} from '@/core/security-rules.mjs';
import { publicAccount } from "@/core/profile.js";
import { NextResponse } from "next/server";
import { ensureDbReady, User, UserProfile } from "@/core/models/index.js";
import { verifyPassword, signSessionToken, sessionCookieOptions } from "@/core/auth.js";
import { checkRateLimit, rateLimitResponse } from "@/core/rate-limit.js";

export async function POST(request) {
 if(!requestOriginAllowed(request))return Response.json({error:'Cross-origin mutation denied.'},{status:403});
  const rl = await checkRateLimit(request, { keyPrefix: "auth:login", limit: 15, windowMs: 60_000 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  try {
    const body = await request.json();
    const identifier = body?.identifier ?? body?.username;
    const username = typeof identifier === "string" ? identifier.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!username || username.length > 254 || !password || password.length > 256) {
      return NextResponse.json({ error: "Email or username and password are required." }, { status: 400 });
    }

    await ensureDbReady();
    const profileByEmail = username.includes("@") ? await UserProfile.findOne({where:{email:username}}) : null;
    const user = username.includes("@") ? (profileByEmail ? await User.findByPk(profileByEmail.userId) : null) : await User.findOne({ where: { username } });
    const matches = verifyPassword(password, user?.passwordHash || DUMMY_PASSWORD_HASH);
    if (!user || !matches) {
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }

    const token = signSessionToken({ id: user.id, username: user.username, displayName: user.displayName, cv:credentialVersion(user.passwordHash) });
    const res = NextResponse.json({
      user: publicAccount(user, profileByEmail || await UserProfile.findByPk(user.id)),
    });
    res.cookies.set(sessionCookieOptions(token));
    return res;
  } catch {
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}

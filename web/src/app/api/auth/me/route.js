import { NextResponse } from "next/server";
import { getSessionUser } from "@/core/auth.js";
import { ensureDbReady, User, UserProfile } from "@/core/models/index.js";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  try {
    await ensureDbReady();
    const user = await User.findByPk(session.id, {
      attributes: ["id", "username", "displayName", "role", "score", "createdAt"],
    });
    return NextResponse.json({ user: user ? {...user.toJSON(), profileComplete: !!(await UserProfile.findByPk(user.id,{attributes:["userId"]}))} : null }, {headers:{"Cache-Control":"no-store"}});
  } catch {
    return NextResponse.json({ user: null });
  }
}

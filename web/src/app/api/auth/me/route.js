import { NextResponse } from "next/server";
import { getSessionUser } from "@/core/auth.js";
import { ensureDbReady, User } from "@/core/models/index.js";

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
    return NextResponse.json({ user: user || null });
  } catch {
    return NextResponse.json({ user: null });
  }
}

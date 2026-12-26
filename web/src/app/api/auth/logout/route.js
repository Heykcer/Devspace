import {requestOriginAllowed} from '@/core/request-origin.mjs';
import { NextResponse } from "next/server";
import { clearSessionCookieOptions } from "@/core/auth.js";

export async function POST(request) {
 if(!requestOriginAllowed(request))return Response.json({error:'Cross-origin mutation denied.'},{status:403});
  const res = NextResponse.json({ ok: true });
  res.cookies.set(clearSessionCookieOptions());
  return res;
}

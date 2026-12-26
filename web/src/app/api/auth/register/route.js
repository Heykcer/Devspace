import {requestOriginAllowed} from '@/core/request-origin.mjs';
import {credentialVersion} from '@/core/security-rules.mjs';
import { NextResponse } from 'next/server';
import { ensureDbReady, User, UserProfile, ActivityLog, Notification } from '@/core/models/index.js';
import { hashPassword, signSessionToken, sessionCookieOptions } from '@/core/auth.js';
import { checkRateLimit, rateLimitResponse } from '@/core/rate-limit.js';
import { validateProfile } from '@/core/profile-rules.mjs';
import { publicAccount } from '@/core/profile.js';
import { getSequelize } from '@/core/db.js';
export async function POST(request) {
 if(!requestOriginAllowed(request))return Response.json({error:'Cross-origin mutation denied.'},{status:403});
  const rl=await checkRateLimit(request,{keyPrefix:'auth:register',limit:10,windowMs:60000});
  if(!rl.allowed)return rateLimitResponse(rl.retryAfterSec);
  let body,p;
  try {body=await request.json();p=validateProfile(body);}catch(e){return NextResponse.json({error:e.message},{status:400});}
  const username=typeof body.username==='string'?body.username.trim().toLowerCase():'';
  const password=body.password;
  if(!/^[a-z0-9_-]{3,40}$/.test(username)||typeof password!=='string'||password.length<8||password.length>256||password!==body.confirmPassword)return NextResponse.json({error:'Use a valid 3–40 character username and matching passwords of 8–256 characters.'},{status:400});
  try {
    await ensureDbReady();
    // Fail before account creation if the session secret is not configured.
    signSessionToken({});
    const passwordHash=hashPassword(password);
    const result=await getSequelize().transaction(async transaction=>{
      const {displayName,...details}=p;
      const user=await User.create({username,displayName,passwordHash,role:'Member'},{transaction});
      const profile=await UserProfile.create({userId:user.id,...details},{transaction});
      await ActivityLog.create({userId:user.id,username,action:'account.created',target:displayName},{transaction});
      await Notification.create({userId:user.id,title:'Welcome to CodeKaisen',message:'Your profile is ready. Start learning or form a team.'},{transaction});
      return {user,profile};
    });
    const {user,profile}=result;
    const res=NextResponse.json({user:publicAccount(user,profile)},{status:201});
    res.cookies.set(sessionCookieOptions(signSessionToken({id:user.id,username:user.username,displayName:user.displayName,cv:credentialVersion(user.passwordHash)})));
    return res;
  } catch(e){return NextResponse.json({error:e.name==='SequelizeUniqueConstraintError'?'Username or email already registered.':'Registration failed.'},{status:e.name==='SequelizeUniqueConstraintError'?409:500});}
}

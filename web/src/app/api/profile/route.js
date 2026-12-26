import {requestOriginAllowed} from '@/core/request-origin.mjs';
import {credentialVersion} from '@/core/security-rules.mjs';
import { NextResponse } from 'next/server';
import { getSessionUser, verifyPassword, hashPassword, signSessionToken, sessionCookieOptions } from '@/core/auth.js';
import { ensureDbReady, User, UserProfile, AccountSecurity, AccountToken } from '@/core/models/index.js';
import { publicAccount, rosterTransaction, icpcMemberships, teamProfiles } from '@/core/profile.js';
import { validateProfile, rosterIssue } from '@/core/profile-rules.mjs';
import { checkRateLimit, rateLimitResponse } from '@/core/rate-limit.js';
export async function GET(){
  const session=await getSessionUser();if(!session)return NextResponse.json({error:'Sign in required.'},{status:401});
  await ensureDbReady();const user=await User.findByPk(session.id);if(!user)return NextResponse.json({error:'Sign in required.'},{status:401});
  return NextResponse.json({user:publicAccount(user,await UserProfile.findByPk(user.id))},{headers:{'Cache-Control':'no-store'}});
}
export async function PATCH(request){
 if(!requestOriginAllowed(request))return Response.json({error:'Cross-origin mutation denied.'},{status:403});
  const rl=await checkRateLimit(request,{keyPrefix:'profile:edit',limit:15});if(!rl.allowed)return rateLimitResponse(rl.retryAfterSec);
  const session=await getSessionUser();if(!session)return NextResponse.json({error:'Sign in required.'},{status:401});
  let body,p;try{body=await request.json();p=validateProfile(body);}catch(e){return NextResponse.json({error:e.message},{status:400});}
  try{
    await ensureDbReady();
    const result=await rosterTransaction(async transaction=>{
      const user=await User.findByPk(session.id,{transaction,lock:transaction.LOCK.UPDATE});
      if(!user||credentialVersion(user.passwordHash)!==session.cv)return {error:'Sign in required.',status:401};
      const old=await UserProfile.findByPk(user.id,{transaction});
      if((!old || old.email!==p.email || body.newPassword) && (typeof body.currentPassword!=='string'||body.currentPassword.length>256||!verifyPassword(body.currentPassword,user.passwordHash)))return {error:'Enter your current password to set/change email or password.',status:400};
      if(body.newPassword && (typeof body.newPassword!=='string'||body.newPassword.length<8||body.newPassword.length>256||body.newPassword!==body.confirmPassword))return {error:'New passwords must match and contain 8–256 characters.',status:400};
      for(const team of await icpcMemberships(user.id,transaction)){
        const roster=await teamProfiles(team.id,transaction);
        // Permit legacy members to complete profiles individually; reject conflicting known institutions.
        const known=roster.map(r=>r.id===user.id?p:r.profile).filter(Boolean);
        const issue=rosterIssue(known);
        if(issue)return {error:`${team.name}: ${issue} Leave or correct the roster first.`,status:409};
      }
      const {displayName,...details}=p;
      await user.update({displayName,...(body.newPassword?{passwordHash:hashPassword(body.newPassword)}:{})},{transaction});
      if(!old || old.email!==details.email){await AccountSecurity.destroy({where:{userId:user.id},transaction});await AccountToken.destroy({where:{userId:user.id},transaction});}
      else if(body.newPassword)await AccountToken.destroy({where:{userId:user.id,purpose:'reset'},transaction});
      if(old)await old.update(details,{transaction});else await UserProfile.create({userId:user.id,...details},{transaction});
      return {user:publicAccount(user,{...details}),cv:credentialVersion(user.passwordHash)};
    });
    if(result.error)return NextResponse.json({error:result.error},{status:result.status});
    const res=NextResponse.json({user:result.user});res.cookies.set(sessionCookieOptions(signSessionToken({id:result.user.id,username:result.user.username,displayName:result.user.displayName,cv:result.cv})));return res;
  }catch(e){return NextResponse.json({error:e.name==='SequelizeUniqueConstraintError'?'Email already registered.':'Profile update failed.'},{status:e.name==='SequelizeUniqueConstraintError'?409:500});}
}

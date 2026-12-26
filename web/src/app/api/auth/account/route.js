import {institutionEmailVerified} from '@/core/profile-rules.mjs';
import {requestOriginAllowed} from '@/core/request-origin.mjs';
import {NextResponse} from 'next/server';
import {getSessionUser,hashPassword,clearSessionCookieOptions} from '@/core/auth.js';
import {AccountSecurity,AccountToken,User,UserProfile,ensureDbReady} from '@/core/models/index.js';
import {getSequelize} from '@/core/db.js';
import {checkRateLimit,rateLimitResponse} from '@/core/rate-limit.js';
import {newAccountToken,tokenDigest,validAccountToken,validPassword,tokenUsable,credentialVersion} from '@/core/security-rules.mjs';
import {mailConfigured,deliverAccountLink} from '@/core/mail.js';
const json=(data,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(){const session=await getSessionUser();if(!session)return json({error:'Sign in required.'},401);const [profile,security]=await Promise.all([UserProfile.findByPk(session.id),AccountSecurity.findByPk(session.id)]);return json({email:profile?.email||null,verified:!!profile&&security?.verifiedEmail===profile.email,institutionEmailVerified:institutionEmailVerified(profile,security),mailConfigured:mailConfigured()});}
export async function POST(request){
 if(!requestOriginAllowed(request))return Response.json({error:'Cross-origin mutation denied.'},{status:403});
 const rate=await checkRateLimit(request,{keyPrefix:'account-security',limit:10,windowMs:60000});if(!rate.allowed)return rateLimitResponse(rate.retryAfterSec);
 let body;try{body=await request.json()}catch{return json({error:'Invalid JSON'},400)}
 const {action,token,password}=body||{};
 try{
 await ensureDbReady();
 if(action==='request-verify'||action==='request-reset'){
  if(!mailConfigured())return json({error:'Email delivery is not configured.'},503);
  const purpose=action==='request-verify'?'verify':'reset';
  const session=purpose==='verify'?await getSessionUser():null;
  if(purpose==='verify'&&!session)return json({error:'Sign in required.'},401);
  const email=typeof body.email==='string'?body.email.trim().toLowerCase().slice(0,254):'';
  const candidate=purpose==='verify'?await UserProfile.findByPk(session.id):await UserProfile.findOne({where:{email}});
  const neutral={message:'If the account exists and a request is allowed, an email will be sent.'};
  if(!candidate)return json(purpose==='verify'?{error:'Add an email in your profile first.'}:neutral,purpose==='verify'?400:200);
  const raw=newAccountToken();
  const issued=await getSequelize().transaction(async transaction=>{
   const user=await User.findByPk(candidate.userId,{transaction,lock:transaction.LOCK.UPDATE});if(!user||(session&&credentialVersion(user.passwordHash)!==session.cv))return null;
   const profile=await UserProfile.findByPk(user.id,{transaction});if(!profile||profile.email!==candidate.email)return null;
   const previous=await AccountToken.findOne({where:{userId:user.id,purpose},transaction});
   if(previous&&Date.now()-new Date(previous.updatedAt).getTime()<120000)return null;
   const digest=tokenDigest(raw);await AccountToken.upsert({userId:user.id,purpose,digest,email:profile.email,expiresAt:new Date(Date.now()+(purpose==='verify'?60:20)*60000)},{transaction});return {email:profile.email,digest};
  });
  if(issued){try{await deliverAccountLink(issued.email,purpose,raw)}catch{await AccountToken.destroy({where:{digest:issued.digest}});if(purpose==='verify')return json({error:'Unable to send email. Try again.'},502);}}
  return json(neutral);
 }
 if(action!=='verify'&&action!=='reset')return json({error:'Unknown action.'},400);
 if(!validAccountToken(token)||(action==='reset'&&!validPassword(password)))return json({error:'Invalid token or password.'},400);
 const digest=tokenDigest(token);const candidate=await AccountToken.findOne({where:{digest,purpose:action}});
 if(!candidate)return json({error:'Invalid or expired link.'},400);
 const changed=await getSequelize().transaction(async transaction=>{
  const user=await User.findByPk(candidate.userId,{transaction,lock:transaction.LOCK.UPDATE});if(!user)return false;
  const row=await AccountToken.findOne({where:{digest,purpose:action},transaction});const profile=await UserProfile.findByPk(user.id,{transaction});
  if(!profile||!tokenUsable(row,profile.email))return false;
  if(action==='verify')await AccountSecurity.upsert({userId:user.id,verifiedEmail:profile.email},{transaction});
  else await user.update({passwordHash:hashPassword(password)},{transaction});
  await AccountToken.destroy({where:action==='reset'?{userId:user.id}:{digest},transaction});return true;
 });
 if(!changed)return json({error:'Invalid or expired link.'},400);
 const response=json({message:action==='verify'?'Email verified.':'Password reset. Sign in again.'});if(action==='reset')response.cookies.set(clearSessionCookieOptions());return response;
 }catch{return json({error:'Account operation failed.'},500);}
}

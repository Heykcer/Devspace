import {getSessionUser} from '@/core/auth.js';
import {AccountSecurity,UserProfile} from '@/core/models/index.js';
import {requestOriginAllowed} from '@/core/request-origin.mjs';
import {checkRateLimit,rateLimitResponse} from '@/core/rate-limit.js';
import {judgeConfig,judgeRequest} from '@/core/judge.js';
import {submissionPayload,signJob,readJob,cleanJudgeResult} from '@/core/judge-rules.mjs';
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
async function access(request,write){const rate=await checkRateLimit(request,{keyPrefix:write?'judge-submit':'judge-read',limit:write?5:30});if(!rate.allowed)return {response:rateLimitResponse(rate.retryAfterSec)};const user=await getSessionUser();if(!user)return {response:json({error:'Sign in first.'},401)};const config=judgeConfig();if(!config)return {response:json({error:'Code runner is not configured by the administrator.'},503)};return {user,config};}
export async function POST(request){
 if(!requestOriginAllowed(request))return json({error:'Cross-origin mutation denied.'},403);
 const a=await access(request,true);if(a.response)return a.response;
 const [profile,security]=await Promise.all([UserProfile.findByPk(a.user.id),AccountSecurity.findByPk(a.user.id)]);if(!profile||security?.verifiedEmail!==profile.email)return json({error:'Verify your email before using the code runner.'},403);
 let payload;try{const reader=request.body?.getReader();if(!reader)throw Error('Missing body');let size=0,parts=[];try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>160000)throw Error('Request too large');parts.push(Buffer.from(value));}}finally{await reader.cancel().catch(()=>{});}payload=submissionPayload(JSON.parse(Buffer.concat(parts).toString('utf8')),a.config.languages);}catch(e){return json({error:e.message},400);}
 try{const result=await judgeRequest(a.config,'/submissions?base64_encoded=true&wait=false',payload);return json({ticket:signJob(result.token,a.user.id,process.env.SESSION_SECRET)},202);}catch{return json({error:'Code runner unavailable. Do not retry repeatedly.'},502);}
}
export async function GET(request){
 const a=await access(request,false);if(a.response)return a.response;
 const ticket=new URL(request.url).searchParams.get('ticket');const token=readJob(ticket,a.user.id,process.env.SESSION_SECRET);if(!token)return json({error:'Invalid or expired run ticket.'},400);
 try{const result=await judgeRequest(a.config,`/submissions/${encodeURIComponent(token)}?base64_encoded=true&fields=status,stdout,stderr,compile_output,time,memory`);return json(cleanJudgeResult(result));}catch{return json({error:'Unable to retrieve result.'},502);}
}

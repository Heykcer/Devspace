import {requestOriginAllowed} from '@/core/request-origin.mjs';
import {NextResponse} from 'next/server';
import {AcademyProgress,ensureDbReady} from '@/core/models/index.js';
import {getSessionUser} from '@/core/auth.js';
import {checkRateLimit,rateLimitResponse} from '@/core/rate-limit.js';
import {lessons,problems} from '@/modules/academy/curriculum.mjs';
const ids=new Set([...lessons,...problems].map(x=>x.id));
export async function GET(request){
 const rl=checkRateLimit(request,{keyPrefix:'academy-read',limit:60}); if(!rl.allowed)return rateLimitResponse(rl.retryAfterSec);
 const user=await getSessionUser(); if(!user)return NextResponse.json({error:'Sign in to save progress.'},{status:401});
 await ensureDbReady(); return NextResponse.json(await AcademyProgress.findAll({where:{userId:user.id},raw:true}));
}
export async function PUT(request){
 if(!requestOriginAllowed(request))return Response.json({error:'Cross-origin mutation denied.'},{status:403});
 const rl=checkRateLimit(request,{keyPrefix:'academy-write',limit:60}); if(!rl.allowed)return rateLimitResponse(rl.retryAfterSec);
 const user=await getSessionUser(); if(!user)return NextResponse.json({error:'Sign in to save progress.'},{status:401});
 let data;try{data=await request.json()}catch{return NextResponse.json({error:'Invalid JSON'},{status:400})}
 const {itemId,status,notes='',reviewDays=null}=data||{};
 if((!ids.has(itemId)&&!(typeof itemId==='string'&&/^cf-[1-9][0-9]{0,8}-[A-Z][A-Z0-9]{0,5}$/.test(itemId)))||!['Todo','Attempted','Solved','Review','Completed'].includes(status)||typeof notes!=='string'||notes.length>4000||![null,1,7,21].includes(reviewDays))return NextResponse.json({error:'Invalid progress record'},{status:400});
 if(lessons.some(l=>l.id===itemId)?!['Todo','Completed','Review'].includes(status):status==='Completed')return NextResponse.json({error:'Invalid status for item'},{status:400});
 await ensureDbReady(); const reviewAt=reviewDays===null?null:new Date(Date.now()+reviewDays*86400000);
 const record={userId:user.id,itemId,status,notes,reviewAt};await AcademyProgress.upsert(record);return NextResponse.json(record);
}

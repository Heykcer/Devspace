import {AcademyCollection,User,ensureDbReady} from '@/core/models/index.js';
import {getSessionUser} from '@/core/auth.js';
import {getSequelize} from '@/core/db.js';
import {checkRateLimit,rateLimitResponse} from '@/core/rate-limit.js';
import {requestOriginAllowed} from '@/core/request-origin.mjs';
import {problems} from '@/modules/academy/curriculum.mjs';
import {parseSheet} from '@/modules/academy/import-links.mjs';
const known=new Map(problems.map(p=>[p.id,p]));
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
async function access(request,write){if(write&&!requestOriginAllowed(request))return {response:json({error:'Cross-origin mutation denied'},403)};const rate=await checkRateLimit(request,{keyPrefix:write?'collections-write':'collections-read',limit:write?10:60});if(!rate.allowed)return {response:rateLimitResponse(rate.retryAfterSec)};const user=await getSessionUser();if(!user)return {response:json({error:'Sign in first'},401)};await ensureDbReady();return {user};}
export async function GET(request){const a=await access(request,false);if(a.response)return a.response;return json({collections:await AcademyCollection.findAll({where:{userId:a.user.id},order:[['createdAt','DESC']],limit:20})});}
export async function POST(request){const a=await access(request,true);if(a.response)return a.response;const b=await request.json().catch(()=>null);if(typeof b?.title!=='string'||!b.title.trim()||b.title.length>100)return json({error:'Enter a collection name (100 characters max)'},400);let items;try{items=parseSheet(b.links,known)}catch(e){return json({error:e.message},400);}return getSequelize().transaction(async transaction=>{await User.findByPk(a.user.id,{transaction,lock:transaction.LOCK.UPDATE});if(await AcademyCollection.count({where:{userId:a.user.id},transaction})>=20)return json({error:'Maximum 20 collections per account'},409);return json({collection:await AcademyCollection.create({userId:a.user.id,title:b.title.trim(),items},{transaction})},201);});}
export async function DELETE(request){const a=await access(request,true);if(a.response)return a.response;const id=new URL(request.url).searchParams.get('id');if(!id||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return json({error:'Invalid collection'},400);const n=await AcademyCollection.destroy({where:{userId:a.user.id,id}});return n?json({ok:true}):json({error:'Collection not found'},404);}

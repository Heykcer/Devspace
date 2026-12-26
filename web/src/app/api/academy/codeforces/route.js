import {NextResponse} from 'next/server';
import {checkRateLimit,rateLimitResponse} from '@/core/rate-limit.js';
import {getSessionUser} from '@/core/auth.js';
let cache=null, pending=null, lastCall=0;
async function cf(method,params={}){
 const url=new URL(`https://codeforces.com/api/${method}`);for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);
 if(Date.now()-lastCall<2100)throw Error('Codeforces request cooling down; retry shortly.');lastCall=Date.now();
 const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error(`Codeforces HTTP ${r.status}`);const data=await r.json();if(data.status!=='OK')throw Error('Codeforces rejected the request.');return data.result;
}
async function catalog(){if(cache&&Date.now()-cache.time<3600000)return cache.items;if(!pending)pending=cf('problemset.problems').then(x=>{const items=x.problems.filter(p=>Number.isInteger(p.contestId)&&/^[A-Z][A-Z0-9]*$/.test(p.index)&&Number.isInteger(p.rating)).map(p=>({id:`cf-${p.contestId}-${p.index}`,title:p.name,rating:p.rating,tags:p.tags,url:`https://codeforces.com/problemset/problem/${p.contestId}/${p.index}`}));cache={time:Date.now(),items};return items}).finally(()=>{pending=null});return pending;}
export async function GET(request){
 const rl=await checkRateLimit(request,{keyPrefix:'academy-cf',limit:20});if(!rl.allowed)return rateLimitResponse(rl.retryAfterSec);
 if(!await getSessionUser())return NextResponse.json({error:'Sign in first.'},{status:401});
 const q=new URL(request.url).searchParams;try{
 const handle=q.get('handle');if(handle!==null){if(!/^[A-Za-z0-9_.-]{1,24}$/.test(handle))return NextResponse.json({error:'Invalid handle'},{status:400});const entries=await cf('user.status',{handle,from:'1',count:'1000'});const solved=[...new Set(entries.filter(s=>s.verdict==='OK'&&Number.isInteger(s.problem?.contestId)).map(s=>`cf-${s.problem.contestId}-${s.problem.index}`))];return NextResponse.json({handle,solved,scanned:entries.length});}
 const min=Number(q.get('min')||800),max=Number(q.get('max')||3500),page=Math.max(1,Math.min(1000,Number(q.get('page'))||1));if(!Number.isInteger(min)||!Number.isInteger(max)||min<800||max>3500||min>max||!Number.isInteger(page))return NextResponse.json({error:'Invalid filters'},{status:400});const tag=(q.get('tag')||'').slice(0,80).toLowerCase();const all=(await catalog()).filter(p=>p.rating>=min&&p.rating<=max&&(!tag||p.tags.some(t=>t.toLowerCase().includes(tag)))).sort((a,b)=>a.rating-b.rating||a.id.localeCompare(b.id));return NextResponse.json({total:all.length,items:all.slice((page-1)*30,page*30),page});
 }catch(e){return NextResponse.json({error:e.message||'Codeforces unavailable'},{status:502});}
}

import {createHash} from 'node:crypto';
import {createLimiter} from './rate-limit-rules.mjs';
import {rateBucket} from './runtime-rules.mjs';
import {getSequelize} from './db.js';
import {ensureDbReady} from './models/index.js';
const take=createLimiter();
// The first request opens a window. PostgreSQL serializes concurrent increments per key.
export async function checkRateLimit(request, options={}) {
 const {keyPrefix='api',limit=120,windowMs=60000,accountId}=options;
 const key=rateBucket(keyPrefix,request.headers,process.env.RATE_LIMIT_IP_HEADER,accountId);
 if(process.env.RATE_LIMIT_BACKEND!=='postgres' && process.env.NODE_ENV!=='production')return take(key,{limit,windowMs});
 try{
  await ensureDbReady();
  const db=getSequelize();
  const bucket=createHash('sha256').update(key).digest('hex');
  const [rows]=await db.query(`INSERT INTO devspace_rate_buckets AS b(bucket_key,hits,expires_at)
    VALUES (:bucket,1,now()+(:windowMs * interval '1 millisecond'))
    ON CONFLICT(bucket_key) DO UPDATE SET
      hits=CASE WHEN b.expires_at<=now() THEN 1 ELSE LEAST(b.hits+1,:limit+1) END,
      expires_at=CASE WHEN b.expires_at<=now() THEN EXCLUDED.expires_at ELSE b.expires_at END
    RETURNING hits, GREATEST(1,ceil(extract(epoch FROM (expires_at-now()))))::integer AS retry`,{replacements:{bucket,windowMs,limit}});
  const {hits,retry}=rows[0];
  // Periodic bounded garbage collection; no private identifiers stored.
  if(Math.random()<0.02)await db.query('DELETE FROM devspace_rate_buckets WHERE expires_at<now() AND bucket_key IN (SELECT bucket_key FROM devspace_rate_buckets WHERE expires_at<now() ORDER BY expires_at LIMIT 500)').catch(()=>{});
  return {allowed:hits<=limit,remaining:Math.max(0,limit-hits),retryAfterSec:hits<=limit?0:retry};
 }catch(err){
  console.error('Rate limiter DB fallback:', err?.message || err);
  return take(key,{limit,windowMs});
 }
}
export function rateLimitResponse(retryAfterSec) {
 return Response.json({error:'Too many requests or rate limiter unavailable. Please try again later.'},{status:429,headers:{'Retry-After':String(retryAfterSec),'Cache-Control':'no-store'}});
}

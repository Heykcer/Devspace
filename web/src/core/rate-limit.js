import {createLimiter,clientRateKey} from './rate-limit-rules.mjs';
const take=createLimiter();
export function checkRateLimit(request, options={}) {
 const {keyPrefix='api',limit=120,windowMs=60000}=options;
 return take(`${keyPrefix}:${clientRateKey(request.headers,process.env.RATE_LIMIT_IP_HEADER)}`,{limit,windowMs});
}
export function rateLimitResponse(retryAfterSec) {
 return Response.json({error:'Too many requests. Please try again later.'},{status:429,headers:{'Retry-After':String(retryAfterSec),'Cache-Control':'no-store'}});
}

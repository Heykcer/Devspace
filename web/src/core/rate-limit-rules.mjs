export function createLimiter({maxBuckets=5000}={}){
 const buckets=new Map();
 return function take(key,{limit=120,windowMs=60000,now=Date.now()}={}){
  let bucket=buckets.get(key);
  if(!bucket&&buckets.size>=maxBuckets){for(const [id,b] of buckets)if(b.until<=now)buckets.delete(id);}
  if(!bucket&&buckets.size>=maxBuckets)return {allowed:false,remaining:0,retryAfterSec:60};
  const timestamps=(bucket?.timestamps||[]).filter(t=>t>now-windowMs);
  if(timestamps.length>=limit)return {allowed:false,remaining:0,retryAfterSec:Math.max(1,Math.ceil((timestamps[0]+windowMs-now)/1000))};
  timestamps.push(now);buckets.set(key,{timestamps,until:now+windowMs});
  return {allowed:true,remaining:limit-timestamps.length,retryAfterSec:0};
 };
}
export function clientRateKey(headers,headerName){
 if(!headerName)return 'shared';
 const value=headers.get(headerName)?.trim();
 // Configure only an infrastructure header that the reverse proxy overwrites, not a user-supplied chain.
 return value&&value.length<=64&&/^[0-9a-fA-F:.]+$/.test(value)?value:'shared';
}

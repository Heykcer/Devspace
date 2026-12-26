export function databasePool(env={}) {
 const fallback=env.NODE_ENV==='production'?5:10;
 const raw=env.DB_POOL_MAX;
 const max=raw===undefined||raw===''?fallback:Number(raw);
 if(!Number.isSafeInteger(max)||max<1||max>20)throw Error('DB_POOL_MAX must be an integer from 1 to 20');
 return {max,min:0,acquire:15000,idle:10000};
}
export function rateBucket(prefix,headers,headerName,accountId){
 if(accountId!==undefined){if(typeof accountId!=='string'||!accountId||accountId.length>128)throw Error('Invalid rate limit account');return `${prefix}:account:${accountId}`;}
 return `${prefix}:network:${clientRateKey(headers,headerName)}`;
}
import {clientRateKey} from './rate-limit-rules.mjs';

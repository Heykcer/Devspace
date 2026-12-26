import {LANGUAGES} from './judge-rules.mjs';
export function judgeConfig(){
 if(process.env.JUDGE0_ENABLED!=='1'||!process.env.JUDGE0_BASE_URL||!process.env.JUDGE0_AUTH_TOKEN)return null;
 try{const url=new URL(process.env.JUDGE0_BASE_URL);if(url.username||url.password||url.search||url.hash||!(url.protocol==='https:'||process.env.NODE_ENV!=='production'&&url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname)))return null;const languages=Object.fromEntries(Object.entries(LANGUAGES).map(([name,id])=>[name,Number(process.env['JUDGE0_LANGUAGE_'+name.toUpperCase()]||id)]));if(Object.values(languages).some(x=>!Number.isSafeInteger(x)||x<=0))return null;return {base:url.href.replace(/\/$/,''),auth:process.env.JUDGE0_AUTH_TOKEN,languages};}catch{return null;}
}
export async function judgeRequest(config,path,body){
 const response=await fetch(config.base+path,{method:body?'POST':'GET',headers:{'X-Auth-Token':config.auth,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error('Code runner rejected the request');
 const reader=response.body?.getReader();if(!reader)throw Error('No judge response');let total=0;const parts=[];try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>1024*1024)throw Error('Judge response too large');parts.push(Buffer.from(value));}}finally{await reader.cancel().catch(()=>{});}return JSON.parse(Buffer.concat(parts).toString('utf8'));
}

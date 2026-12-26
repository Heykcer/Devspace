import {createHmac,timingSafeEqual} from 'node:crypto';
export const LANGUAGES=Object.freeze({cpp:54,python:71,javascript:63});
const tokenPattern=/^[a-f0-9-]{36}$/i;
export function submissionPayload(body,languages=LANGUAGES){
 if(!body||!Object.hasOwn(languages,body.language)||!Number.isSafeInteger(languages[body.language])||languages[body.language]<=0||typeof body.code!=='string'||!body.code.trim()||Buffer.byteLength(body.code)>24000||typeof body.input!=='string'||Buffer.byteLength(body.input)>16000||typeof body.expected!=='string'||Buffer.byteLength(body.expected)>16000)throw Error('Invalid language or input (code ≤24 KB; input/output ≤16 KB).');
 const b64=s=>Buffer.from(s,'utf8').toString('base64');
 return {language_id:languages[body.language],source_code:b64(body.code),stdin:b64(body.input),...(body.compare===true?{expected_output:b64(body.expected)}:{}),cpu_time_limit:2,cpu_extra_time:0.5,wall_time_limit:5,memory_limit:128000,stack_limit:64000,max_file_size:256,max_processes_and_or_threads:16,enable_network:false,number_of_runs:1};
}
function digest(secret,data){return createHmac('sha256',secret).update('devspace-judge-v1:'+data).digest('base64url');}
export function signJob(token,user,secret,now=Date.now()){
 if(!tokenPattern.test(token)||!user||typeof secret!=='string'||secret.length<32)throw Error('Invalid judge job configuration');
 const payload=Buffer.from(JSON.stringify({token,user,expires:now+15*60*1000})).toString('base64url');return payload+'.'+digest(secret,payload);
}
export function readJob(ticket,user,secret,now=Date.now()){
 if(typeof ticket!=='string'||ticket.length>1024||typeof secret!=='string'||secret.length<32)return null;
 const parts=ticket.split('.');if(parts.length!==2)return null;
 const [payload,sig]=parts,expected=digest(secret,payload),a=Buffer.from(sig),b=Buffer.from(expected);if(a.length!==b.length||!timingSafeEqual(a,b))return null;
 try{const data=JSON.parse(Buffer.from(payload,'base64url').toString('utf8'));return data.user===user&&Number.isSafeInteger(data.expires)&&data.expires>now&&tokenPattern.test(data.token)?data.token:null;}catch{return null;}
}
export function cleanJudgeResult(data){
 if(!data||!Number.isInteger(data.status?.id))throw Error('Invalid judge response');
 const text=x=>typeof x==='string'?Buffer.from(x.slice(0,120000),'base64').toString('utf8').slice(0,24000):'';
 return {statusId:data.status.id,status:String(data.status.description||'Unknown').slice(0,100),stdout:text(data.stdout),stderr:text(data.stderr),compileOutput:text(data.compile_output),time:typeof data.time==='string'?data.time.slice(0,30):null,memory:Number.isFinite(data.memory)?data.memory:null,pending:[1,2].includes(data.status.id)};
}

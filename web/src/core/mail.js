export function mailConfigured(){return !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM && process.env.APP_ORIGIN);}
export async function deliverAccountLink(email,purpose,token){
 if(!mailConfigured())throw Error('Mail is not configured');
 const origin=new URL(process.env.APP_ORIGIN);
 if(origin.protocol!=='https:' && !(process.env.NODE_ENV!=='production' && ['localhost','127.0.0.1'].includes(origin.hostname)))throw Error('HTTPS origin required');
 const url=new URL('/account-security',origin);url.hash=new URLSearchParams({purpose,token}).toString();
 const subject=purpose==='verify'?'Verify your CodeKaisen email':'Reset your CodeKaisen password';
 const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.MAIL_FROM,to:[email],subject,text:`${subject}:\n${url.href}\nThis link expires shortly. If you did not request it, ignore this email.`}),signal:AbortSignal.timeout(10000),cache:'no-store'});
 if(!response.ok)throw Error('Mail provider rejected request');
}

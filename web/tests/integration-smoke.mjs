// Explicitly opt in against a disposable local database. Never run this against production.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import pg from 'pg';
import {tokenDigest,newAccountToken} from '../src/core/security-rules.mjs';
const base=new URL(process.env.DEVSPACE_TEST_ORIGIN||'http://localhost:3000');
if(process.env.DEVSPACE_INTEGRATION!=='1'||!['localhost','127.0.0.1'].includes(base.hostname)||!process.env.DATABASE_URL||!new URL(process.env.DATABASE_URL).pathname.endsWith('_test'))throw Error('Use DEVSPACE_INTEGRATION=1, a local app and a disposable DATABASE_URL ending in _test.');
const db=new pg.Client({connectionString:process.env.DATABASE_URL});await db.connect();
const stamp=crypto.randomBytes(5).toString('hex');
const password='Training-test-123!';
async function api(path,{method='GET',cookie='',body,origin=base.origin,status=200}={}){
 const headers={Origin:origin,...(cookie?{Cookie:cookie}:{}),...(body?{'Content-Type':'application/json'}:{})};
 const r=await fetch(new URL(path,base),{method,headers,...(body?{body:JSON.stringify(body)}:{})});
 const text=await r.text();assert.equal(r.status,status,`${method} ${path}: ${text.slice(0,400)}`);
 const data=JSON.parse(text);return {data,cookie:r.headers.get('set-cookie')?.split(';')[0]||''};
}
async function register(suffix,institution='Training University',domain='training.example'){
 const username=`test_${stamp}_${suffix}`;const email=`${username}@example.org`;
 const profile={displayName:`Training ${suffix}`,email,educationStatus:'student',institution,institutionDomain:domain,country:'India',degree:'B.Tech',branch:'CSE',startYear:String(new Date().getFullYear()-1),graduationYear:String(new Date().getFullYear()+3)};
 const r=await api('/api/auth/register',{method:'POST',body:{...profile,username,password,confirmPassword:password},status:201});
 assert.ok(r.cookie);return {...r,profile,username,id:r.data.user.id};
}
async function issue(user,purpose,expiry=Date.now()+60000){const token=newAccountToken();await db.query('INSERT INTO account_tokens ("userId",purpose,digest,email,"expiresAt","createdAt","updatedAt") VALUES ($1,$2,$3,$4,$5,NOW(),NOW()) ON CONFLICT ("userId",purpose) DO UPDATE SET digest=EXCLUDED.digest,email=EXCLUDED.email,"expiresAt"=EXCLUDED."expiresAt","updatedAt"=NOW()',[user.id,purpose,tokenDigest(token),user.profile.email,new Date(expiry)]);return token;}
try{
 const a=await register('a'),b=await register('b'),c=await register('c'),d=await register('d','Other University','other.example');
 assert.equal((await db.query('SELECT id FROM users WHERE id=$1',[a.id])).rowCount,1,'Server and test script must use the same database.');
 await api('/api/training',{status:401});
 await api('/api/training',{method:'POST',cookie:a.cookie,origin:'https://untrusted.example',body:{action:'start',setId:'foundation',duration:60},status:403});
 const team=(await api('/api/teams',{method:'POST',cookie:a.cookie,body:{name:`Training ${stamp}`,track:'ICPC'},status:201})).data.data;
 await api('/api/teams',{method:'POST',cookie:a.cookie,body:{action:'invite',teamId:team.id,username:d.username},status:409});
 await api('/api/training',{method:'POST',cookie:a.cookie,body:{action:'start',setId:'foundation',duration:60,teamId:team.id},status:409});
 for(const member of [b,c])await api('/api/teams',{method:'POST',cookie:a.cookie,body:{action:'invite',teamId:team.id,username:member.username}});
 const contest=(await api('/api/training',{method:'POST',cookie:a.cookie,body:{action:'start',setId:'foundation',duration:60,teamId:team.id},status:201})).data.contest;
 const first=contest.problemIds[0],second=contest.problemIds[1];
 await api('/api/training',{method:'POST',cookie:d.cookie,body:{action:'attempt',id:contest.id,problemId:first,verdict:'accepted'},status:404});
 await api('/api/training',{method:'POST',cookie:b.cookie,body:{action:'attempt',id:contest.id,problemId:first,verdict:'wrong'}});
 const accepted=(await api('/api/training',{method:'POST',cookie:c.cookie,body:{action:'attempt',id:contest.id,problemId:first,verdict:'accepted'}})).data.contest;
 assert.equal(accepted.solved,1);assert.ok(accepted.penalty>=20);
 await api('/api/training',{method:'POST',cookie:c.cookie,body:{action:'attempt',id:contest.id,problemId:first,verdict:'accepted'},status:409});
 await api('/api/training',{method:'POST',cookie:b.cookie,body:{action:'finish',id:contest.id},status:403});
 await api('/api/training',{method:'POST',cookie:a.cookie,body:{action:'finish',id:contest.id}});
 await api('/api/training',{method:'POST',cookie:b.cookie,body:{action:'upsolve',id:contest.id,problemId:second}});
 assert.ok((await api('/api/academy',{cookie:b.cookie})).data.some(r=>r.itemId===second&&r.status==='Review'));
 const history=(await api('/api/training',{cookie:b.cookie})).data;assert.equal(history.contests.find(x=>x.id===contest.id).solved,1);
 await api('/api/training',{method:'POST',cookie:a.cookie,body:{action:'schedule',setId:'foundation',at:new Date(Date.now()+3600000).toISOString()},status:201});
 assert.ok((await api('/api/planner',{cookie:a.cookie})).data.schedules.some(s=>s.title==='Foundation speed drill'));
 const project=(await api('/api/projects',{method:'POST',cookie:a.cookie,body:{title:`Project ${stamp}`,category:'Personal'},status:201})).data.data;
 const workspace=(await api('/api/workspace',{method:'POST',cookie:a.cookie,body:{action:'createWorkspace',name:`Workspace ${stamp}`},status:201})).data.workspace;
 const snapshot=(await api('/api/workspace',{method:'POST',cookie:a.cookie,body:{action:'importProject',workspaceId:workspace.id,projectId:project.id},status:201})).data.page;
 assert.equal(snapshot.title,project.title);await api(`/api/workspace?workspace=${workspace.id}&page=${snapshot.id}`,{cookie:d.cookie,status:404});
 const expired=await issue(d,'verify',Date.now()-1000);await api('/api/auth/account',{method:'POST',body:{action:'verify',token:expired},status:400});
 const verify=await issue(d,'verify');await api('/api/auth/account',{method:'POST',body:{action:'verify',token:verify}});await api('/api/auth/account',{method:'POST',body:{action:'verify',token:verify},status:400});
 assert.equal((await api('/api/auth/account',{cookie:d.cookie})).data.verified,true);
 const reset=await issue(d,'reset');const newPassword='Training-reset-456!';await api('/api/auth/account',{method:'POST',body:{action:'reset',token:reset,password:newPassword}});
 assert.equal((await api('/api/auth/me',{cookie:d.cookie})).data.user,null);
 await api('/api/auth/account',{method:'POST',body:{action:'reset',token:reset,password:newPassword},status:400});
 const fresh=await api('/api/auth/login',{method:'POST',body:{username:d.username,password:newPassword}});assert.ok(fresh.cookie);
 await api('/api/profile',{method:'PATCH',cookie:fresh.cookie,body:{...d.profile,email:`changed_${stamp}@example.org`,currentPassword:newPassword}});
 assert.equal((await api('/api/auth/account',{cookie:fresh.cookie})).data.verified,false);
 console.log('Integration smoke passed (test tokens inserted directly; actual email delivery not tested).');
}finally{await db.end();}

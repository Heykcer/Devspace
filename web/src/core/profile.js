import { UserProfile, Team, TeamMember, AccountSecurity } from './models/index.js';
import { getSequelize } from './db.js';
export function publicAccount(user, profile) {
  return {id:user.id,username:user.username,displayName:user.displayName,role:user.role,score:user.score,createdAt:user.createdAt,profile:profile ? Object.fromEntries(['email','educationStatus','institution','institutionDomain','country','degree','branch','startYear','graduationYear','codeforcesHandle','leetcodeHandle'].map(k=>[k,profile[k]])):null};
}
// Serialize roster and education edits across processes using a transaction-scoped PostgreSQL lock.
export function rosterTransaction(fn) {
  const db=getSequelize();
  return db.transaction(async transaction=>{await db.query('SELECT pg_advisory_xact_lock(64219031)',{transaction});return fn(transaction);});
}
export async function icpcMemberships(userId,transaction) {
  const rows=await TeamMember.findAll({where:{userId},transaction});
  return Team.findAll({where:{id:rows.map(r=>r.teamId),track:'ICPC'},transaction});
}
export async function teamProfiles(teamId,transaction) {
  const rows=await TeamMember.findAll({where:{teamId},transaction});
  const profiles=await UserProfile.findAll({where:{userId:rows.map(r=>r.userId)},transaction});
  return rows.map(r=>({id:r.userId,profile:profiles.find(p=>p.userId===r.userId)||null}));
}

export async function rosterInstitutionEmailIssue(roster,transaction){
 if(process.env.ICPC_REQUIRE_INSTITUTION_EMAIL!=='1')return '';
 const {institutionEmailVerified}=await import('./profile-rules.mjs');
 const security=await AccountSecurity.findAll({where:{userId:roster.map(r=>r.id)},transaction});
 return roster.every(r=>institutionEmailVerified(r.profile,security.find(s=>s.userId===r.id)))?'':'Each contestant must verify a matching institution-domain mailbox for this training policy.';
}

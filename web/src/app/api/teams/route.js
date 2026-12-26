import {requestOriginAllowed} from '@/core/request-origin.mjs';
import {fn,col} from 'sequelize';
import { rosterTransaction, teamProfiles } from "@/core/profile.js";
import { rosterIssue } from "@/core/profile-rules.mjs";
import { NextResponse } from "next/server";
import { ensureDbReady, Team, TeamMember, User, UserProfile, Problem, ActivityLog, Notification } from "@/core/models/index.js";
import { getSessionUser } from "@/core/auth.js";
import { checkRateLimit, rateLimitResponse } from "@/core/rate-limit.js";

export async function GET(request) {
  const rl = await checkRateLimit(request, { keyPrefix: "teams:get", limit: 120 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await ensureDbReady();
  const mine = await TeamMember.findAll({ where: { userId: session.id } });
  const ids = mine.map(m => m.teamId);
  const teams = await Team.findAll({ where: { id: ids } });
  const memberships = await TeamMember.findAll({ where: { teamId: ids } });
  const users = await User.findAll({ where: { id: [...new Set([session.id, ...memberships.map(m => m.userId)])] }, attributes: ["id", "username", "displayName", "role", "score"] });
  const scores=await Problem.findAll({where:{userId:users.map(u=>u.id),status:["Solved","Upsolved"]},attributes:["userId",[fn("COUNT",col("id")),"solvedCount"]],group:["userId"],raw:true});
  const scoreMap=new Map(scores.map(s=>[s.userId,Number(s.solvedCount)]));
  for(const u of users)u.score=scoreMap.get(u.id)||0;
  users.sort((a,b) => b.score-a.score);

  const userMap = new Map(users.map((u) => [u.id, u]));
  const profiles = await UserProfile.findAll({where:{userId:users.map(u=>u.id)}});
  const enrichedTeams = teams.map((t) => {
    const members = memberships
      .filter((m) => m.teamId === t.id)
      .map((m) => ({ ...userMap.get(m.userId)?.toJSON(), teamRole: m.role }))
      .filter((m) => m.id);
    const totalScore = members.reduce((sum, m) => sum + (m.score || 0), 0);
    const issue=t.track==="ICPC"?rosterIssue(members.map(m=>profiles.find(p=>p.userId===m.id))):"";
    return { ...t.toJSON(), members, totalScore, rosterIssue:issue, rosterComplete:t.track==="ICPC"&&!issue&&members.length===3 };
  });

  enrichedTeams.sort((a, b) => b.totalScore - a.totalScore);

  return NextResponse.json({
    teams: enrichedTeams.map(t => ({ ...t, canManage: t.createdBy === session.id })),
    leaderboard: users,
  });
}

export async function POST(request) {
 if(!requestOriginAllowed(request))return Response.json({error:'Cross-origin mutation denied.'},{status:403});
  const rl = await checkRateLimit(request, { keyPrefix: "teams:post", limit: 40 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  await ensureDbReady();

  return rosterTransaction(async transaction => {
    const fail=(error,status=400)=>NextResponse.json({error},{status});
    const actor=await User.findByPk(session.id,{transaction});
    if(!actor)return fail("Sign in required",401);
    if(body.action === "leave" || body.action === "remove") {
      const team=await Team.findByPk(body.teamId,{transaction});
      if(!team)return fail("Team not found",404);
      const target=body.action==="leave"?session.id:body.userId;
      if(body.action==="remove" && team.createdBy!==session.id)return fail("Forbidden",403);
      const membership=await TeamMember.findOne({where:{teamId:team.id,userId:target},transaction});
      if(!membership)return fail("Membership not found",404);
      if(target===team.createdBy){
        const remaining=await TeamMember.findAll({where:{teamId:team.id},transaction,order:[["createdAt","ASC"],["id","ASC"]]});
        const next=remaining.find(m=>m.userId!==target);
        if(next){await team.update({createdBy:next.userId},{transaction});await next.update({role:"Lead"},{transaction});}
        else await team.destroy({transaction});
      }
      await membership.destroy({transaction});return NextResponse.json({ok:true});
    }
    if (body.action === "join") return fail("Ask the team owner to add you.",403);
    if (body.action === "invite") {
      const team=await Team.findOne({where:{id:body.teamId,createdBy:session.id},transaction});
      if(!team)return fail("Team not found",404);
      const member=await User.findOne({where:{username:String(body.username||"").trim().toLowerCase()},transaction});
      if(!member)return fail("User not found",404);
      const roster=await teamProfiles(team.id,transaction);
      if(roster.some(r=>r.id===member.id))return NextResponse.json({ok:true});
      if(team.track==="ICPC"){
        const issue=rosterIssue([...roster.map(r=>r.profile),await UserProfile.findByPk(member.id,{transaction})]);
        if(issue)return fail(issue,409);
      }
      await TeamMember.create({teamId:team.id,userId:member.id,role:"Member"},{transaction});
      return NextResponse.json({ok:true});
    }
    if(body.action)return fail("Unknown action");
    const name=String(body.name||"").trim();
    const track=String(body.track||"ICPC");
    if(!name||name.length>80)return fail("Team name must be 1–80 characters");
    if(!["ICPC","IICPC","Hackathon","Client Project","Research"].includes(track))return fail("Invalid track");
    if(track==="ICPC") {const issue=rosterIssue([await UserProfile.findByPk(actor.id,{transaction})]);if(issue)return fail(issue,409);}
    if(await Team.findOne({where:{name},transaction}))return fail("Team name already exists",409);
    const team=await Team.create({name,track,createdBy:session.id},{transaction});
    await TeamMember.create({teamId:team.id,userId:session.id,role:"Lead"},{transaction});
    await ActivityLog.create({userId:session.id,username:session.username,action:"team.created",target:team.name},{transaction});
    return NextResponse.json({data:team},{status:201});
  });
}

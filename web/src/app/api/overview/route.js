import { NextResponse } from "next/server";
import { ensureDbReady, Problem, Doc, Schedule, Plan, TypingSession, Project } from "@/core/models/index.js";
import { getSessionUser } from "@/core/auth.js";
import { checkRateLimit, rateLimitResponse } from "@/core/rate-limit.js";
import { Op, fn, col } from "sequelize";
export async function GET(request) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({error:"Sign in to view your workspace"}, {status:401,headers:{'Cache-Control':'no-store'}});
  const rl = await checkRateLimit(request, { keyPrefix: "overview", limit: 60, accountId:session.id });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);
  await ensureDbReady();
  const where = {userId:session.id};
  const [total, solved, docs, projects, plans, best, upcoming, topics] = await Promise.all([
    Problem.count({where}), Problem.count({where:{...where,status:["Solved","Upsolved"]}}), Doc.count({where}), Project.count({where}), Plan.count({where:{...where,status:"Active"}}), TypingSession.max("wpm",{where}), Schedule.findAll({where:{...where,scheduledAt:{[Op.gte]:new Date()}},order:[["scheduledAt","ASC"]],limit:5}), Problem.findAll({where,attributes:["topic","status",[fn("COUNT",col("id")),"count"]],group:["topic","status"],raw:true})
  ]);
  const coverage = Object.create(null);
  for(const p of topics){ const t=coverage[p.topic] ||= {total:0,solved:0}; t.total+=Number(p.count); if(["Solved","Upsolved"].includes(p.status)) t.solved+=Number(p.count); }
  return NextResponse.json({name:session.displayName,total,solved,docs,projects,plans,best:best||0,upcoming,coverage},{headers:{"Cache-Control":"no-store"}});
}

import { randomUUID } from 'node:crypto';
import { Op } from 'sequelize';
import { Workspace as W, WorkspaceMember as M, WorkspacePage as P, User, Doc, ensureDbReady } from '@/core/models/index.js';
import { getSessionUser } from '@/core/auth.js';
import { checkRateLimit, rateLimitResponse } from '@/core/rate-limit.js';
import { uuid, canEdit, cleanBlocks } from '@/modules/workspace/rules.mjs';
const json=(data,status=200)=>Response.json(data,{status});
const fail=(error,status=400)=>json({error},status);
const name=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
async function access(id,userId,transaction){
 if(!uuid(id))return null;
 const w=await W.findByPk(id,{transaction,...(transaction?{lock:transaction.LOCK.UPDATE}:{})});
 if(!w)return null;
 if(w.ownerId===userId)return {w,role:'owner'};
 const m=await M.findOne({where:{workspaceId:id,userId,accepted:true},transaction});
 return m?{w,role:m.role}:null;
}
async function run(request,write){
 const rate=checkRateLimit(request,{keyPrefix:'workspace',limit:150});if(!rate.allowed)return rateLimitResponse(rate.retryAfterSec);
 const u=await getSessionUser();if(!u)return fail('Sign in to access your workspace',401);
 await ensureDbReady();
 if(!write){
  const id=new URL(request.url).searchParams.get('workspace');
  if(!id){const memberships=await M.findAll({where:{userId:u.id}});const owned=await W.findAll({where:{ownerId:u.id}});const shared=await W.findAll({where:{id:{[Op.in]:memberships.map(m=>m.workspaceId)}}});return json({workspaces:[...owned.map(w=>({...w.toJSON(),role:'owner'})),...shared.map(w=>({...w.toJSON(),role:memberships.find(m=>m.workspaceId===w.id).role, pending:!memberships.find(m=>m.workspaceId===w.id).accepted}))]});}
  const a=await access(id,u.id);if(!a)return fail('Workspace not found',404);
  const pages=await P.findAll({where:{workspaceId:id},attributes:{exclude:['blocks']},order:[['createdAt','ASC']]});
  const pageId=new URL(request.url).searchParams.get('page');
  if(pageId&&!uuid(pageId))return fail('Invalid page');
  const page=pageId?await P.findOne({where:{id:pageId,workspaceId:id}}):null;
  if(pageId&&!page)return fail('Page not found',404);
  let members=[];if(a.role==='owner'){const rows=await M.findAll({where:{workspaceId:id}});const users=await User.findAll({where:{id:{[Op.in]:rows.map(m=>m.userId)}},attributes:['id','username']});members=rows.map(m=>({...m.toJSON(),username:users.find(x=>x.id===m.userId)?.username}));}
  return json({pages,page,role:a.role,members});
 }
 const b=await request.json().catch(()=>null);if(!b||typeof b!=='object')return fail('Invalid request');
 if(b.action==='createWorkspace'){if(!name(b.name,100))return fail('Name required');return json({workspace:await W.create({name:name(b.name,100),ownerId:u.id})},201);}
 if(!uuid(b.workspaceId))return fail('Invalid workspace');
 return W.sequelize.transaction(async t=>{
  if(b.action==='accept'||b.action==='decline'){const w=await W.findByPk(b.workspaceId,{transaction:t,lock:t.LOCK.UPDATE});if(!w)return fail('Not found',404);const m=await M.findOne({where:{workspaceId:b.workspaceId,userId:u.id,accepted:false},transaction:t});if(!m)return fail('Invitation not found',404);if(b.action==='accept')await m.update({accepted:true},{transaction:t});else await m.destroy({transaction:t});return json({ok:true});}
  const a=await access(b.workspaceId,u.id,t);if(!a)return fail('Workspace not found',404);
  if(b.action==='invite'||b.action==='removeMember'){
   if(a.role!=='owner')return fail('Owner only',403);
   if(b.action==='removeMember'){if(!uuid(b.userId))return fail('Invalid member');await M.destroy({where:{workspaceId:a.w.id,userId:b.userId},transaction:t});return json({ok:true});}
   if(!['editor','viewer'].includes(b.role))return fail('Invalid role');const target=await User.findOne({where:{username:name(b.username,40)},transaction:t});if(!target||target.id===u.id)return fail('Invalid member');const [m,created]=await M.findOrCreate({where:{workspaceId:a.w.id,userId:target.id},defaults:{role:b.role,accepted:false},transaction:t});if(!created)return fail('Already invited or a member',409);return json({ok:true});
  }
  if(!canEdit(a.role))return fail('Read-only workspace',403);
  if(b.action==='createPage'||b.action==='importLegacy'){
   let parentId=b.parentId||null;if(parentId&&(!uuid(parentId)||!await P.findOne({where:{id:parentId,workspaceId:a.w.id,trashed:false},transaction:t})))return fail('Invalid parent');
   let title=name(b.title,180)||'Untitled',blocks=[],legacyId=null;
   if(b.action==='importLegacy'){if(!uuid(b.docId))return fail('Invalid document');const doc=await Doc.findOne({where:{id:b.docId,userId:u.id},transaction:t});if(!doc)return fail('Document not found',404);const existing=await P.findOne({where:{workspaceId:a.w.id,legacyId:doc.id},transaction:t});if(existing)return json({page:existing});title=doc.title;legacyId=doc.id;blocks=[{id:randomUUID(),type:'markdown',text:doc.content||'',checked:false}];}
   return json({page:await P.create({workspaceId:a.w.id,parentId,title,blocks,legacyId},{transaction:t})},201);
  }
  if(!uuid(b.pageId))return fail('Invalid page');const p=await P.findOne({where:{id:b.pageId,workspaceId:a.w.id},transaction:t});if(!p)return fail('Page not found',404);
  if(b.version!==p.version)return fail('Page changed. Reload before editing again.',409);
  if(b.action==='save'){if(p.trashed)return fail('Restore page first');let blocks;try{blocks=cleanBlocks(b.blocks);}catch(e){return fail(e.message);}await p.update({title:name(b.title,180)||'Untitled',blocks,version:p.version+1},{transaction:t});}
  else if(b.action==='trash'||b.action==='restore'){
   if(b.action==='trash'&&await P.count({where:{workspaceId:a.w.id,parentId:p.id,trashed:false},transaction:t}))return fail('Trash child pages first');
   if(b.action==='restore'&&p.parentId&&!await P.findOne({where:{workspaceId:a.w.id,id:p.parentId,trashed:false},transaction:t}))return fail('Restore parent first');
   await p.update({trashed:b.action==='trash',version:p.version+1},{transaction:t});
  }else return fail('Unknown action');
  return json({page:p});
 });
}
async function safe(request,write){try{return await run(request,write);}catch(e){console.error('Workspace request failed',e);return fail('Workspace request failed',500);}}
export const GET=request=>safe(request,false);
export const POST=request=>safe(request,true);

import {initialPageContent,legacyPageContent} from '@/modules/workspace/page-content.mjs';
import {requestOriginAllowed} from '@/core/request-origin.mjs';
import {projectSnapshot} from '@/modules/workspace/project-snapshot.mjs';
import {permissions,mentions} from '@/modules/workspace/collaboration.mjs';
import {searchPages} from '@/modules/workspace/knowledge.mjs';
import { randomUUID } from 'node:crypto';
import { Op } from 'sequelize';
import { Workspace as W, WorkspaceMember as M, WorkspacePage as P, User, Doc, Project, Notification, WorkspacePagePolicy as Policy, WorkspaceRevision as Revision, WorkspaceComment as Comment, ensureDbReady } from '@/core/models/index.js';
import { getSessionUser } from '@/core/auth.js';
import { checkRateLimit, rateLimitResponse } from '@/core/rate-limit.js';
import { uuid, canEdit, cleanBlocks } from '@/modules/workspace/rules.mjs';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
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
 const rate=await checkRateLimit(request,{keyPrefix:'workspace',limit:150});if(!rate.allowed)return rateLimitResponse(rate.retryAfterSec);
 const u=await getSessionUser();if(!u)return fail('Sign in to access your workspace',401);
 await ensureDbReady();
 if(!write){
  const id=new URL(request.url).searchParams.get('workspace');
  if(!id){const memberships=await M.findAll({where:{userId:u.id}});const owned=await W.findAll({where:{ownerId:u.id}});const shared=await W.findAll({where:{id:{[Op.in]:memberships.map(m=>m.workspaceId)}}});return json({workspaces:[...owned.map(w=>({...w.toJSON(),role:'owner'})),...shared.map(w=>({...w.toJSON(),role:memberships.find(m=>m.workspaceId===w.id).role, pending:!memberships.find(m=>m.workspaceId===w.id).accepted}))]});}
  const a=await access(id,u.id);if(!a)return fail('Workspace not found',404);
  const params=new URL(request.url).searchParams;
  if(params.has('databasePage')){
   const pageId=params.get('databasePage');if(!uuid(pageId))return fail('Invalid page');
   const page=await P.findOne({where:{id:pageId,workspaceId:id,trashed:false},attributes:['id','blocks']});
   if(!page)return fail('Page not found',404);
   return json({userId:u.id,pageId,blocks:page.blocks.filter(b=>b.type==='database')});
  }
  if(params.has('knowledge')){
   const query=(params.get('q')||'').trim().slice(0,200),backlink=params.get('backlink')||'';
   if(backlink&&!uuid(backlink))return fail('Invalid backlink');
   const offset=Number(params.get('offset')||0);if(!Number.isSafeInteger(offset)||offset<0||offset>100000)return fail('Invalid offset');
   const rows=await P.findAll({where:{workspaceId:id,trashed:false},order:[['id','ASC']],limit:51,offset});
   return json({results:searchPages(rows.slice(0,50),query,backlink),next:rows.length>50?offset+50:null});
  }
  if(params.has('collaboration')){
   const pageId=params.get('page');if(!uuid(pageId))return fail('Invalid page');
   const page=await P.findOne({where:{id:pageId,workspaceId:id}});if(!page)return fail('Page not found',404);
   const policy=await Policy.findByPk(page.id);const rights=permissions(a.role,policy,page.trashed,u.id);
   const comments=await Comment.findAll({where:{pageId},order:[['createdAt','DESC']],limit:100});
   const revisionRows=await Revision.findAll({where:{pageId},attributes:['version','authorId','createdAt','title','trashed'],order:[['version','DESC']],limit:100});
   const actors=revisionRows.length?await User.findAll({where:{id:{[Op.in]:[...new Set(revisionRows.map(r=>r.authorId))]}},attributes:['id','username']}):[];
   const names=new Map(actors.map(a=>[a.id,a.username]));const revisions=revisionRows.map(r=>({...r.toJSON(),archivedBy:names.get(r.authorId)||null}));
   const revision=params.get('revision');let snapshot=null;
   if(revision!==null){if(!/^\d+$/.test(revision)||Number(revision)>2147483647)return fail('Invalid revision');snapshot=await Revision.findOne({where:{pageId,version:Number(revision)}});if(!snapshot)return fail('Revision not found',404);}
   return json({userId:u.id,role:a.role,rights,policy:rights.manage?policy:null,comments,revisions,snapshot,version:page.version,page:String(page.version)===params.get('version')?null:page});
  }
  const pages=await P.findAll({where:{workspaceId:id},attributes:{exclude:['blocks']},order:[['createdAt','ASC']]});
  const pageId=new URL(request.url).searchParams.get('page');
  if(pageId&&!uuid(pageId))return fail('Invalid page');
  const page=pageId?await P.findOne({where:{id:pageId,workspaceId:id}}):null;
  if(pageId&&!page)return fail('Page not found',404);
  let members=[];if(a.role==='owner'){const rows=await M.findAll({where:{workspaceId:id}});const users=await User.findAll({where:{id:{[Op.in]:rows.map(m=>m.userId)}},attributes:['id','username']});members=rows.map(m=>({...m.toJSON(),username:users.find(x=>x.id===m.userId)?.username}));}
  return json({pages,page,role:a.role,members,userId:u.id,rights:page?permissions(a.role,await Policy.findByPk(page.id),page.trashed,u.id):null});
 }
 const b=await request.json().catch(()=>null);if(!b||typeof b!=='object')return fail('Invalid request');
 if(b.expectedUserId!==undefined&&b.expectedUserId!==u.id)return fail('Account changed. Reload before saving.',403);
 if(b.action==='createWorkspace'){if(!name(b.name,100))return fail('Name required');return json({workspace:await W.create({name:name(b.name,100),ownerId:u.id})},201);}
 if(!uuid(b.workspaceId))return fail('Invalid workspace');
 return W.sequelize.transaction(async t=>{
  if(b.action==='accept'||b.action==='decline'){const w=await W.findByPk(b.workspaceId,{transaction:t,lock:t.LOCK.UPDATE});if(!w)return fail('Not found',404);const m=await M.findOne({where:{workspaceId:b.workspaceId,userId:u.id,accepted:false},transaction:t});if(!m)return fail('Invitation not found',404);if(b.action==='accept')await m.update({accepted:true},{transaction:t});else await m.destroy({transaction:t});return json({ok:true});}
  const a=await access(b.workspaceId,u.id,t);if(!a)return fail('Workspace not found',404);
  if(b.action==='invite'||b.action==='removeMember'||b.action==='changeRole'){
   if(a.role!=='owner')return fail('Owner only',403);
   if(b.action==='changeRole'){if(!uuid(b.userId)||!['editor','viewer'].includes(b.role))return fail('Invalid member or role');const [changed]=await M.update({role:b.role},{where:{workspaceId:a.w.id,userId:b.userId},transaction:t});return changed?json({ok:true}):fail('Member not found',404);}
   if(b.action==='removeMember'){if(!uuid(b.userId))return fail('Invalid member');await M.destroy({where:{workspaceId:a.w.id,userId:b.userId},transaction:t});return json({ok:true});}
   if(!['editor','viewer'].includes(b.role))return fail('Invalid role');const target=await User.findOne({where:{username:name(b.username,40)},transaction:t});if(!target||target.id===u.id)return fail('Invalid member');const [m,created]=await M.findOrCreate({where:{workspaceId:a.w.id,userId:target.id},defaults:{role:b.role,accepted:false},transaction:t});if(!created)return fail('Already invited or a member',409);return json({ok:true});
  }
  if(['createPage','importLegacy','importProject'].includes(b.action)){
   if(!canEdit(a.role))return fail('Read-only workspace',403);
   let parentId=b.parentId||null;if(parentId&&(!uuid(parentId)||!await P.findOne({where:{id:parentId,workspaceId:a.w.id,trashed:false},transaction:t})))return fail('Invalid parent');
   if(parentId&&!permissions(a.role,await Policy.findByPk(parentId,{transaction:t}),false,u.id).edit)return fail('Parent page editing not permitted',403);
   let title=name(b.title,180)||'Untitled',blocks=[],legacyId=null;
   if(b.action==='createPage'){try{blocks=initialPageContent(b.template,randomUUID);}catch(e){return fail(e.message);}if(b.template==='research-review'&&!name(b.title,180))title='Untitled Research Paper';}
   if(b.action==='importLegacy'){if(!uuid(b.docId))return fail('Invalid document');const doc=await Doc.findOne({where:{id:b.docId,userId:u.id},transaction:t});if(!doc)return fail('Document not found',404);const existing=await P.findOne({where:{workspaceId:a.w.id,legacyId:doc.id},transaction:t});if(existing)return json({page:existing});title=doc.title;legacyId=doc.id;try{blocks=legacyPageContent(doc,randomUUID);}catch(e){return fail(e.message);}}
   if(b.action==='importProject'){if(!uuid(b.projectId))return fail('Invalid project');const project=await Project.findOne({where:{id:b.projectId,userId:u.id},transaction:t});if(!project)return fail('Project not found',404);title=project.title;try{blocks=cleanBlocks(projectSnapshot(project,randomUUID));}catch(e){return fail(e.message);}}
   return json({page:await P.create({workspaceId:a.w.id,parentId,title,blocks,legacyId},{transaction:t})},201);
  }
  if(!uuid(b.pageId))return fail('Invalid page');const p=await P.findOne({where:{id:b.pageId,workspaceId:a.w.id},transaction:t});if(!p)return fail('Page not found',404);
  const policy=await Policy.findByPk(p.id,{transaction:t});const rights=permissions(a.role,policy,p.trashed,u.id);
  if(b.action==='setPolicy'){
   if(!rights.manage)return fail('Owner only',403);
   if(!['owner','editors'].includes(b.editScope)||!['owner','editors','members'].includes(b.commentScope))return fail('Invalid policy');
   await Policy.upsert({pageId:p.id,editScope:b.editScope,commentScope:b.commentScope,memberRestrictions:policy?.memberRestrictions||{}},{transaction:t});return json({ok:true});
  }
  if(b.action==='setMemberPolicy'){
   if(!rights.manage)return fail('Owner only',403);
   if(!uuid(b.userId)||typeof b.restrictEdit!=='boolean'||typeof b.restrictComment!=='boolean')return fail('Invalid member policy');
   if(!await M.findOne({where:{workspaceId:a.w.id,userId:b.userId,accepted:true},transaction:t}))return fail('Accepted member not found',404);
   const memberId=b.userId.toLowerCase();const restrictions={...(policy?.memberRestrictions||{})};if(!b.restrictEdit&&!b.restrictComment)delete restrictions[memberId];else restrictions[memberId]={edit:!b.restrictEdit,comment:!b.restrictComment};
   await Policy.upsert({pageId:p.id,editScope:policy?.editScope||'editors',commentScope:policy?.commentScope||'members',memberRestrictions:restrictions},{transaction:t});return json({ok:true});
  }
  if(b.action==='comment'){
   if(!rights.comment)return fail('Commenting not permitted',403);
   const text=typeof b.text==='string'?b.text.trim():'';if(!text||text.length>4000||!uuid(b.commentId))return fail('Invalid comment');
   const existing=await Comment.findByPk(b.commentId,{transaction:t});if(existing)return existing.pageId===p.id&&existing.authorId===u.id?json({ok:true}):fail('Comment ID conflict',409);
   const author=await User.findByPk(u.id,{transaction:t});if(!author)return fail('Account not found',401);
   await Comment.create({id:b.commentId,pageId:p.id,authorId:u.id,authorName:author.username,text},{transaction:t});
   const names=mentions(text);if(names.length){const members=await M.findAll({where:{workspaceId:a.w.id,accepted:true},transaction:t});const targets=await User.findAll({where:{id:{[Op.in]:[a.w.ownerId,...members.map(m=>m.userId)]},username:{[Op.in]:names}},transaction:t});await Notification.bulkCreate(targets.filter(x=>x.id!==u.id).map(x=>({userId:x.id,title:'Workspace mention',message:'@'+author.username+' mentioned you in a workspace comment.'})),{transaction:t});}
   return json({ok:true});
  }
  if(b.action==='resolveComment'||b.action==='deleteComment'){
   if(!uuid(b.commentId)||p.trashed)return fail('Invalid comment');const c=await Comment.findOne({where:{id:b.commentId,pageId:p.id},transaction:t});if(!c)return fail('Comment not found',404);
   if(!rights.manage&&c.authorId!==u.id&&!(b.action==='resolveComment'&&rights.edit))return fail('Not permitted',403);
   if(b.action==='deleteComment')await c.destroy({transaction:t});else await c.update({resolved:b.resolved===true},{transaction:t});return json({ok:true});
  }
  if(['trash','restore'].includes(b.action)?!rights.trash:!rights.edit)return fail('Page editing not permitted',403);
  if(b.version!==p.version)return json({error:'Page changed. Review the latest version before saving.',page:p},409);
  async function snapshot(){await Revision.create({pageId:p.id,version:p.version,authorId:u.id,title:p.title,blocks:p.blocks,trashed:p.trashed},{transaction:t});await Revision.destroy({where:{pageId:p.id,version:{[Op.lte]:p.version-100}},transaction:t});}
  if(b.action==='save'||b.action==='restoreRevision'){
   let source=b;if(b.action==='restoreRevision'){if(!Number.isSafeInteger(b.revision)||b.revision<1||b.revision>=p.version)return fail('Invalid revision');source=await Revision.findOne({where:{pageId:p.id,version:b.revision},transaction:t});if(!source)return fail('Revision not found',404);}
   let blocks;try{blocks=cleanBlocks(source.blocks);}catch(e){return fail(e.message);}const linked=[...new Set([...blocks.filter(x=>x.type==='pageLink'&&x.text).map(x=>x.text.toLowerCase()),...blocks.flatMap(x=>(x.database?.properties||[]).filter(p=>p.type==='relation'&&p.targetPage).map(p=>p.targetPage.toLowerCase()))])];if(linked.length&&await P.count({where:{workspaceId:a.w.id,id:{[Op.in]:linked}},transaction:t})!==linked.length)return fail('Linked pages must belong to this workspace');
   await snapshot();await p.update({title:name(source.title,180)||'Untitled',blocks,version:p.version+1},{transaction:t});
  }else if(b.action==='trash'||b.action==='restore'){
   if(b.action==='trash'&&await P.count({where:{workspaceId:a.w.id,parentId:p.id,trashed:false},transaction:t}))return fail('Trash child pages first');
   if(b.action==='restore'&&p.parentId&&!await P.findOne({where:{workspaceId:a.w.id,id:p.parentId,trashed:false},transaction:t}))return fail('Restore parent first');
   if(p.trashed!==(b.action==='trash')){await snapshot();await p.update({trashed:b.action==='trash',version:p.version+1},{transaction:t});}
  }else return fail('Unknown action');
  return json({page:p});
 });
}
async function safe(request,write){try{return await run(request,write);}catch(e){console.error('Workspace request failed',e);return fail('Workspace request failed',500);}}
export const GET=request=>safe(request,false);
export const POST=request=>requestOriginAllowed(request)?safe(request,true):fail('Cross-origin mutation denied.',403);

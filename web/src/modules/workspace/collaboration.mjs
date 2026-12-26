export function permissions(role, policy={}, trashed=false,userId=null){
 const owner=role==='owner', editor=role==='editor', member=owner||editor||role==='viewer';
 const restriction=policy?.memberRestrictions?.[userId]||{};
 const write=owner||(editor&&policy?.editScope!=='owner'&&restriction.edit!==false);
 return {manage:owner,edit:!trashed&&write,comment:!trashed&&member&&(owner||policy?.commentScope!=='owner'&&(editor||policy?.commentScope!=='editors')&&restriction.comment!==false),trash:write};
}
export function mentions(text){return [...new Set([...text.matchAll(/(?:^|\s)@([a-z0-9_-]{3,40})(?![a-z0-9_-])/gi)].map(m=>m[1].toLowerCase()))].slice(0,20);}
const canonical=value=>JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const same=(a,b)=>canonical(a)===canonical(b);
// Conservative three-way merge: concurrent changes to the same block or ordering require review.
export function mergePage(base,local,remote){
 const conflicts=[];
 if(!base||base.id!==local.id||base.id!==remote.id||remote.trashed)return {conflicts:['Page unavailable or missing base revision']};
 function choose(b,l,r,label){if(same(l,r)||same(b,r))return l;if(same(b,l))return r;conflicts.push(label);return r;}
 const title=choose(base.title,local.title,remote.title,'Page title');
 const ids=p=>p.blocks.map(x=>x.id);const order=choose(ids(base),ids(local),ids(remote),'Block order or additions/deletions');
 const maps=[base,local,remote].map(p=>new Map(p.blocks.map(b=>[b.id,b])));
 const blocks=new Map();for(const id of new Set(maps.flatMap(m=>[...m.keys()]))){const b=choose(...maps.map(m=>m.get(id)),`Block ${id}`);if(b)blocks.set(id,b);}
 if(conflicts.length)return {conflicts};
 return {conflicts:[],page:{...remote,title,blocks:order.filter(id=>blocks.has(id)).map(id=>blocks.get(id))}};
}
export const draftKey=(user,workspace,page)=>`devspace:draft:v1:${user}:${workspace}:${page}`;

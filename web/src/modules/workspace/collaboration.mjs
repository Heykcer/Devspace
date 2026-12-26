export function permissions(role, policy={}, trashed=false,userId=null){
 const owner=role==='owner', editor=role==='editor', member=owner||editor||role==='viewer';
 const restriction=policy?.memberRestrictions?.[userId]||{};
 const write=owner||(editor&&policy?.editScope!=='owner'&&restriction.edit!==false);
 return {manage:owner,edit:!trashed&&write,comment:!trashed&&member&&(owner||policy?.commentScope!=='owner'&&(editor||policy?.commentScope!=='editors')&&restriction.comment!==false),trash:write};
}
export function mentions(text){return [...new Set([...text.matchAll(/(?:^|\s)@([a-z0-9_-]{3,40})(?![a-z0-9_-])/gi)].map(m=>m[1].toLowerCase()))].slice(0,20);}
const canonical=value=>JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const same=(a,b)=>canonical(a)===canonical(b);
// Recognize one contiguous edit per side; ambiguous or overlapping edits stay manual.
export function mergeText(base,local,remote){
 if(local===remote||base===remote)return local;if(base===local)return remote;
 if([base,local,remote].some(v=>typeof v!=='string'||v.length>200000))return null;
 const original=Array.from(base);
 function change(text){const next=Array.from(text);let start=0,end=original.length,tail=next.length;while(start<end&&start<tail&&original[start]===next[start])start++;while(end>start&&tail>start&&original[end-1]===next[tail-1]){end--;tail--;}return {start,end,insert:next.slice(start,tail)};}
 const a=change(local),b=change(remote);
 const ordered=[a,b].sort((x,y)=>x.start-y.start||x.end-y.end);
 const [first,second]=ordered;if(first.end>second.start||first.start===second.start||first.end===second.start&&(first.start===first.end||second.start===second.end))return null;
 const merged=[...original.slice(0,first.start),...first.insert,...original.slice(first.end,second.start),...second.insert,...original.slice(second.end)].join('');return merged.length<=200000?merged:null;
}
// Conservative three-way merge: concurrent changes to the same block or ordering require review.
export function mergePage(base,local,remote){
 const conflicts=[];
 if(!base||base.id!==local.id||base.id!==remote.id||remote.trashed)return {conflicts:['Page unavailable or missing base revision']};
 function choose(b,l,r,label){if(same(l,r)||same(b,r))return l;if(same(b,l))return r;conflicts.push(label);return r;}
 const title=choose(base.title,local.title,remote.title,'Page title');
 const ids=p=>p.blocks.map(x=>x.id);const order=choose(ids(base),ids(local),ids(remote),'Block order or additions/deletions');
 const maps=[base,local,remote].map(p=>new Map(p.blocks.map(b=>[b.id,b])));
 const blocks=new Map();for(const id of new Set(maps.flatMap(m=>[...m.keys()]))){const [b,l,r]=maps.map(m=>m.get(id));let merged;const meta=x=>x&&Object.fromEntries(Object.entries(x).filter(([k])=>k!=='text'));if(b&&l&&r&&b.type!=='database'&&b.type!=='pageLink'&&same(meta(b),meta(l))&&same(meta(b),meta(r))){const text=mergeText(b.text,l.text,r.text);if(text!==null)merged={...r,text};}if(!merged)merged=choose(b,l,r,`Block ${id}`);if(merged)blocks.set(id,merged);}
 if(conflicts.length)return {conflicts};
 return {conflicts:[],page:{...remote,title,blocks:order.filter(id=>blocks.has(id)).map(id=>blocks.get(id))}};
}
export const draftKey=(user,workspace,page)=>`devspace:draft:v1:${user}:${workspace}:${page}`;

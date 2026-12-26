// Derived values never execute user-supplied JavaScript.
export const formulaOps=['add','subtract','multiply','divide','modulo','power','min','max','percent'];
export const rollupOps=['count','sum','average','min','max','median','range'];
export function relationTarget(db, relation, blocks){
 return blocks.find(b=>b.type==='database'&&b.id===relation.target&&(relation.targetPage?b.pageId===relation.targetPage:(b.pageId||null)===(db.pageId||null)));
}
export function derivedValue(db,row,p,blocks=[],seen=new Set(),budget={remaining:256}){
 const key=`${db.pageId||'local'}:${db.id}:${row.id}:${p.id}`;
 if(--budget.remaining<0||seen.has(key)||seen.size>=20)return null;
 const next=new Set(seen).add(key),data=db.database;
 const get=(r,k,d=db)=>{const field=d.database.properties.find(x=>x.id===k);return field?derivedValue(d,r,field,blocks,next,budget):null;};
 if(p.type==='formula'){
  const a=get(row,p.left),b=get(row,p.right);
  if(!Number.isFinite(a)||!Number.isFinite(b))return null;
  const n=p.operation==='add'?a+b:p.operation==='subtract'?a-b:p.operation==='multiply'?a*b:p.operation==='divide'&&b!==0?a/b:p.operation==='modulo'&&b!==0?a%b:p.operation==='power'?Math.pow(a,b):p.operation==='min'?Math.min(a,b):p.operation==='max'?Math.max(a,b):p.operation==='percent'&&b!==0?a/b*100:NaN;
  return Number.isFinite(n)?n:null;
 }
 if(p.type==='rollup'){
  const relation=data.properties.find(x=>x.id===p.relation&&x.type==='relation');
  if(!relation)return null;
  const target=relationTarget(db,relation,blocks);
  if(!target)return null;
  const ids=row.values[relation.id];if(!Array.isArray(ids))return null;
  const rows=target.database.rows.filter(r=>ids.includes(r.id));
  if(p.operation==='count')return rows.length;
  const nums=rows.map(r=>get(r,p.field,target)).filter(Number.isFinite);
  if(!nums.length||budget.remaining<0)return null;
  if(p.operation==='sum'||p.operation==='average'){const sum=nums.reduce((a,b)=>a+b,0),n=p.operation==='sum'?sum:sum/nums.length;return Number.isFinite(n)?n:null;}
  if(p.operation==='median'){nums.sort((a,b)=>a-b);const i=Math.floor(nums.length/2);return nums.length%2?nums[i]:nums[i-1]/2+nums[i]/2;}
  if(p.operation==='range'){const n=Math.max(...nums)-Math.min(...nums);return Number.isFinite(n)?n:null;}
  return p.operation==='min'?Math.min(...nums):p.operation==='max'?Math.max(...nums):null;
 }
 return Object.hasOwn(row.values,p.id)?row.values[p.id]:null;
}
export function pageRefs(blocks){const out=new Set();for(const b of blocks||[]){if(b.type==='pageLink')out.add(b.text.toLowerCase());for(const property of b.database?.properties||[])if(property.type==='relation'&&property.targetPage)out.add(property.targetPage.toLowerCase());for(const m of (b.text||'').matchAll(/\[\[page:([0-9a-f-]{36})\]\]/gi))out.add(m[1].toLowerCase());}return out;}
export function searchPages(pages,query='',backlink=''){
 const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);const results=[];
 for(const p of pages){if(p.trashed)continue;const parts=[p.title,...(p.blocks||[]).flatMap(b=>[b.text,...(b.database?.properties||[]).map(x=>x.name),...(b.database?.rows||[]).map(r=>[r.title,...Object.values(r.values)].join(' '))])];const hay=parts.join(' ').toLowerCase();if(!terms.every(t=>hay.includes(t))||backlink&&!pageRefs(p.blocks).has(backlink.toLowerCase()))continue;const hit=parts.find(s=>terms.some(t=>String(s).toLowerCase().includes(t)))||p.title;results.push({id:p.id,title:p.title,snippet:String(hit).slice(0,240)});}
 return results;
}
// A deliberately limited Mermaid flowchart subset; no HTML, links or directives.
export function parseFlowchart(source){
 if(typeof source!=='string'||source.length>12000)throw Error('Diagram too large');
 const lines=source.trim().split(/\r?\n|;/).map(s=>s.trim()).filter(s=>s&&!s.startsWith('%% '));
 const head=/^(?:graph|flowchart)\s+(TD|TB|LR|RL|BT)$/.exec(lines.shift()||'');if(!head)throw Error('Use flowchart TD or LR (basic flowchart syntax)');
 const nodes=new Map(),edges=[];const read=s=>{const m=/^([A-Za-z][\w-]{0,63})(?:\[([^\[\]<>]{1,100})\]|\(([^()<>]{1,100})\)|\{([^{}<>]{1,100})\})?$/.exec(s.trim());if(!m)throw Error('Unsupported node syntax');if(!nodes.has(m[1])||m[2]||m[3]||m[4])nodes.set(m[1],{id:m[1],label:m[2]||m[3]||m[4]||m[1],shape:m[4]?'diamond':m[3]?'round':'rect'});return m[1];};
 for(const line of lines){const parts=line.split(/\s*-->\s*/);const ids=parts.map(read);for(let i=1;i<ids.length;i++)edges.push([ids[i-1],ids[i]]);if(nodes.size>40||edges.length>80)throw Error('Diagram capacity exceeded');}
 if(!nodes.size)throw Error('Add at least one node');return {direction:head[1],nodes:[...nodes.values()],edges};
}

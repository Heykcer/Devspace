export function projectSnapshot(project,makeId){
 const block=(type,text,checked=false)=>({id:makeId(),type,text,checked});
 const tasks=Array.isArray(project.tasks)?project.tasks:[];
 return [block('heading','Project overview'),block('text',`Category: ${project.category}`),block('text',project.description||'No description provided.'),block('callout','Snapshot only: task changes here do not update the original project.'),block('heading','Tasks and milestones'),...tasks.map(t=>block('todo',`[${t.status}] ${t.title}`,t.status==='Done')),block('heading','Engineering decisions'),block('text','Record architecture decisions, requirements, risks and release notes here.')];
}

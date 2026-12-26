import {problems,lessons} from './curriculum.mjs';
export const trainingSets=[
 {id:'foundation',title:'Foundation speed drill',ids:['cses-1068','cses-1083','cses-1069','cses-1094','cses-1070']},
 {id:'patterns',title:'Core pattern mixed contest',ids:['cses-1621','cses-1090','cses-1646','cses-1640','cses-1141','cses-1629','cses-1661']},
 {id:'regional',title:'Regional-style algorithm practice',ids:['cses-1085','cses-1193','cses-1671','cses-1675','cses-1130','cses-1688','cses-1651','cses-1662']},
];
export const catalog=new Map(problems.map(p=>[p.id,p]));
export function contestDeadline(c){return new Date(c.startedAt).getTime()+c.duration*60000;}
export function recordAttempt(contest,id,verdict,now=Date.now()){
 if(!contest.problemIds.includes(id)||!['accepted','wrong'].includes(verdict))throw Error('Invalid submission.');
 const start=new Date(contest.startedAt).getTime();if(contest.finishedAt||now<start||now>=contestDeadline(contest))throw Error('Contest is not active.');
 const previous=contest.attempts?.[id]||{wrong:0};if(previous.accepted)throw Error('Problem already accepted.');
 if(previous.wrong>=1000)throw Error('Attempt limit reached.');
 return {...contest.attempts,[id]:verdict==='accepted'?{...previous,accepted:true,minute:Math.floor((now-start)/60000)}:{wrong:previous.wrong+1}};
}
export function contestScore(c){return Object.values(c.attempts||{}).reduce((a,v)=>v.accepted?{solved:a.solved+1,penalty:a.penalty+v.minute+20*v.wrong}:a,{solved:0,penalty:0});}
export function nextTraining(records){const map=new Map(records.map(r=>[r.itemId,r]));const next=lessons.find(l=>map.get(l.id)?.status!=='Completed');const due=records.filter(r=>r.reviewAt&&new Date(r.reviewAt).getTime()<=Date.now());return {lesson:next||null,due,practice:(next?.problems||problems).filter(p=>map.get(p.id)?.status!=='Solved').slice(0,3)};}

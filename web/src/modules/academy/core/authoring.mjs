import {canonicalProblemLink} from '../import-links.mjs';
import {validSlug} from './catalog.mjs';
export function isAcademyAdmin(id,configured='') {return typeof id==='string'&&configured.split(',').map(x=>x.trim()).filter(x=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x)).includes(id);}
const text=(v,max)=>{if(typeof v!=='string'||!v.trim()||v.length>max)throw Error('Invalid text (max '+max+')');return v.trim()};
const slug=v=>{if(!validSlug(v))throw Error('Invalid identifier');return v};
export function normalizeProblem(input){
 const p=canonicalProblemLink(input?.url);return {...p,title:text(input.title||p.title,160),source:text(input.source,200),difficulty:['easy','medium','hard','unknown'].includes(input.difficulty)?input.difficulty:'unknown'};
}
export function normalizeDraft(input){
 if(!input||!Array.isArray(input.pathIds)||!input.pathIds.length||input.pathIds.length>81||!Array.isArray(input.modules)||input.modules.length>50)throw Error('Invalid course structure');
 const ids=new Set();const unique=v=>{slug(v);if(ids.has(v))throw Error('Duplicate module or lesson ID');ids.add(v);return v};
 const modules=input.modules.map(m=>{if(!Array.isArray(m.lessons)||m.lessons.length>100)throw Error('Invalid lessons');return {id:unique(m.id),title:text(m.title,160),lessons:m.lessons.map(l=>{if(!Array.isArray(l.problemIds)||l.problemIds.length>100||l.problemIds.some(x=>typeof x!=='string'||x.length>120||!/^[a-zA-Z0-9-]+$/.test(x)))throw Error('Invalid problem references');return {id:unique(l.id),title:text(l.title,160),body:text(l.body,12000),problemIds:[...new Set(l.problemIds)]}})}});
 const draft={id:slug(input.id),title:text(input.title,160),description:text(input.description,2000),pathIds:[...new Set(input.pathIds.map(slug))],modules};
 if(JSON.stringify(draft).length>250000)throw Error('Course too large');return draft;
}
export function validatePublish(draft,paths,problems){if(!draft.modules.length||draft.modules.some(m=>!m.lessons.length))throw Error('Every module needs a lesson');if(draft.pathIds.some(id=>!paths.has(id)))throw Error('Unknown or unpublished path');if(draft.modules.some(m=>m.lessons.some(l=>l.problemIds.some(id=>!problems.has(id)))))throw Error('Unknown problem reference');return draft;}

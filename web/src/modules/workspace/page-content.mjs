import {cleanBlocks} from './rules.mjs';
import {templates} from './templates.mjs';
export function initialPageContent(template, makeId){
 if(template===undefined)return [];
 if(template!=='research-review')throw Error('Unknown page template');
 const research=templates.find(t=>t.name==='Research paper review');
 return cleanBlocks(research.blocks.map(([type,text])=>({id:makeId(),type,text,checked:false})));
}
export function legacyPageContent(doc,makeId){
 const blocks=[{id:makeId(),type:'markdown',text:doc.content||'',checked:false}];
 if(doc.tags)blocks.push({id:makeId(),type:'text',text:'Legacy tags: '+doc.tags,checked:false});
 return cleanBlocks(blocks);
}

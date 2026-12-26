import {cleanDatabase,databaseMarkdown} from './database.mjs';
export const types=['text','heading','subheading','bullet','number','todo','quote','callout','code','divider','table','mermaid','equation','toggle','markdown','database','pageLink'];
export const uuid = x => typeof x==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
export const canEdit = role => ['owner','editor'].includes(role);
export function cleanBlocks(blocks){
  if(!Array.isArray(blocks)||blocks.length>500) throw Error('Maximum 500 blocks per page');
  const ids=new Set();
  const result=blocks.map(b=>{if(!b||!uuid(b.id)||ids.has(b.id)||!types.includes(b.type)||typeof b.text!=='string'||b.text.length>200000) throw Error('Invalid block');if(b.type==='pageLink'&&b.text!==''&&!uuid(b.text))throw Error('Choose a valid linked page');ids.add(b.id);return {id:b.id,type:b.type,text:b.text,checked:b.checked===true,...(b.type==='database'?{database:cleanDatabase(b.database)}:{})};});
  if(JSON.stringify(result).length>500000) throw Error('Page exceeds size limit');
  return result;
}
export function toMarkdown(blocks,allBlocks=blocks,pageId){return blocks.map(b=>{switch(b.type){case 'pageLink':return '[[page:'+b.text+']]';case 'database':return databaseMarkdown(b.database,b.id,allBlocks,pageId);case 'heading':return '# '+b.text;case 'subheading':return '## '+b.text;case 'bullet':return '- '+b.text;case 'number':return '1. '+b.text;case 'todo':return '- ['+(b.checked?'x':' ')+'] '+b.text;case 'quote':case 'callout':return '> '+b.text;case 'code':case 'mermaid':return '```'+(b.type==='mermaid'?'mermaid':'')+'\n'+b.text+'\n```';case 'divider':return '---';case 'equation':return '$$\n'+b.text+'\n$$';default:return b.text;}}).join('\n\n');}

import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {knowledgeView,legacyQuery} from '../src/modules/workspace/views.mjs';
import {initialPageContent,legacyPageContent} from '../src/modules/workspace/page-content.mjs';
import {cleanBlocks} from '../src/modules/workspace/rules.mjs';
test('research and docs select their own legacy category',()=>{
 assert.equal(knowledgeView('research').template,'research-review');
 assert.equal(knowledgeView('docs').template,undefined);
 assert.equal(legacyQuery('research',2).get('category'),'research');
 assert.equal(legacyQuery('research',2).get('page'),'2');
 assert.equal(legacyQuery('unknown').get('category'),'docs');
});
test('research template creates valid independent blocks',()=>{
 const a=initialPageContent('research-review',randomUUID),b=initialPageContent('research-review',randomUUID);
 assert.deepEqual(cleanBlocks(a),a);assert.ok(a.some(x=>x.text.includes('Bibliographic')));
 assert.notEqual(a[0].id,b[0].id);assert.deepEqual(initialPageContent(undefined,randomUUID),[]);
 assert.throws(()=>initialPageContent('invalid',randomUUID),/Unknown/);
});
test('legacy import preserves original markdown and tags without modification',()=>{
 const doc=Object.freeze({content:'# Note\n\n```mermaid\ngraph TD\n```\n',tags:'paper,notes'});
 const blocks=legacyPageContent(doc,randomUUID);
 assert.equal(blocks[0].text,doc.content);assert.equal(blocks[0].type,'markdown');
 assert.equal(blocks[1].text,'Legacy tags: paper,notes');
 assert.deepEqual(cleanBlocks(blocks),blocks);
 assert.equal(legacyPageContent({content:''},randomUUID).length,1);
});
test('legacy import rejects oversized content rather than truncating it',()=>{
 assert.throws(()=>legacyPageContent({content:'x'.repeat(200001)},randomUUID),/Invalid block/);
});
test('both knowledge routes use the same workspace component',()=>{
 const read=p=>readFileSync(new URL('../src/'+p,import.meta.url),'utf8');
 assert.match(read('app/docs/page.jsx'),/modules\/workspace\/Workspace.jsx/);
 assert.match(read('app/research/page.jsx'),/modules\/workspace\/Workspace.jsx/);
 assert.match(read('app/research/page.jsx'),/view="research"/);
});

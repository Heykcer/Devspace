import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanBlocks,canEdit,toMarkdown} from '../src/modules/workspace/rules.mjs';
const id='12345678-1234-1234-1234-123456789abc';
test('only owner and editor roles write',()=>{assert.equal(canEdit('owner'),true);assert.equal(canEdit('editor'),true);assert.equal(canEdit('viewer'),false);assert.equal(canEdit(undefined),false);});
test('block validation strips unknown properties and rejects malformed content',()=>{const b={id,type:'todo',text:'Task',checked:true,ownerId:'evil'};assert.deepEqual(cleanBlocks([b]),[{id,type:'todo',text:'Task',checked:true}]);assert.throws(()=>cleanBlocks([b,b]));assert.throws(()=>cleanBlocks([{...b,type:'html'}]));assert.throws(()=>cleanBlocks([{...b,text:123}]));assert.throws(()=>cleanBlocks(Array(501).fill(b)));});
test('markdown exports task and code blocks',()=>{assert.equal(toMarkdown([{type:'todo',text:'Task',checked:true},{type:'mermaid',text:'graph TD'}]),'- [x] Task\n\n```mermaid\ngraph TD\n```');});

import test from 'node:test';
import assert from 'node:assert/strict';
import {permissions,mentions,mergePage,draftKey} from '../src/modules/workspace/collaboration.mjs';
const block=(id,text=id)=>({id,text,type:'text',checked:false});
const original={id:'page',title:'Title',version:1,trashed:false,blocks:[block('a'),block('b')]};
const page=(changes={},version=1)=>({...structuredClone(original),version,...changes});
test('default permissions preserve owner/editor/viewer boundaries',()=>{
 assert.deepEqual(permissions('owner'),{manage:true,edit:true,comment:true,trash:true});
 assert.deepEqual(permissions('editor'),{manage:false,edit:true,comment:true,trash:true});
 assert.deepEqual(permissions('viewer'),{manage:false,edit:false,comment:true,trash:false});
 assert.deepEqual(permissions('unknown'),{manage:false,edit:false,comment:false,trash:false});
});
test('role and member restrictions cannot grant privileges or lock out owner',()=>{
 const policy={editScope:'owner',commentScope:'editors',memberRestrictions:{x:{edit:true,comment:true},y:{edit:false,comment:false}}};
 assert.equal(permissions('editor',policy,false,'x').edit,false);
 assert.equal(permissions('viewer',policy,false,'x').comment,false);
 assert.equal(permissions('owner',policy,false,'y').edit,true);
 assert.equal(permissions('editor',{memberRestrictions:policy.memberRestrictions},false,'y').trash,false);
 assert.equal(permissions('editor',{memberRestrictions:policy.memberRestrictions},false,'y').comment,false);
 assert.equal(permissions('owner',policy,true).edit,false);
 assert.equal(permissions('owner',policy,true).comment,false);
 assert.equal(permissions('owner',policy,true).trash,true);
});
test('mentions are unique, normalized, bounded and exclude email addresses',()=>{
 assert.deepEqual(mentions('@Alice @alice @BOB_2 test@hidden.com @ab @'+ 'a'.repeat(41)),['alice','bob_2']);
 assert.equal(mentions(Array.from({length:25},(_,i)=>'@user'+i).join(' ')).length,20);
});
test('merge independent block edits and adopt latest version',()=>{
 const local=page({blocks:[block('a','local'),block('b')]});const remote=page({blocks:[block('a'),block('b','remote')]},2);
 const out=mergePage(original,local,remote);assert.deepEqual(out.conflicts,[]);assert.equal(out.page.version,2);assert.deepEqual(out.page.blocks.map(b=>b.text),['local','remote']);
});
test('merge one-sided block additions and independent title changes',()=>{
 const out=mergePage(original,page({blocks:[...original.blocks,block('c')]}),page({title:'New title'},2));
 assert.deepEqual(out.conflicts,[]);assert.equal(out.page.title,'New title');assert.equal(out.page.blocks.length,3);
});
test('conflicting same block edits and delete-versus-edit are never overwritten automatically',()=>{
 assert.ok(mergePage(original,page({blocks:[block('a','local'),block('b')]}),page({blocks:[block('a','remote'),block('b')]},2)).conflicts.length);
 assert.ok(mergePage(original,page({blocks:[block('b')]}),page({blocks:[block('a','remote'),block('b')]},2)).conflicts.length);
});
test('conflicting reorder and additions require manual review',()=>{
 assert.ok(mergePage(original,page({blocks:[block('b'),block('a')]}),page({blocks:[...original.blocks,block('c')]},2)).conflicts.length);
});
test('trashed or unrelated pages cannot be merged',()=>{
 assert.ok(mergePage(original,page(),page({trashed:true},2)).conflicts.length);
 assert.ok(mergePage(original,page(),page({id:'other'},2)).conflicts.length);
});
test('object key order does not cause false merge conflicts',()=>{
 const remote=page({blocks:[{checked:false,type:'text',text:'a',id:'a'},block('b')]},2);
 assert.equal(mergePage(original,page({blocks:[block('a','changed'),block('b')]}),remote).page.blocks[0].text,'changed');
});
test('browser draft keys separate accounts, workspaces and pages',()=>{
 assert.notEqual(draftKey('a','w','p'),draftKey('b','w','p'));
 assert.notEqual(draftKey('a','w','p'),draftKey('a','x','p'));
 assert.notEqual(draftKey('a','w','p'),draftKey('a','w','q'));
});

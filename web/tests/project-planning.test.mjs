import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTask } from '../src/modules/projects/rules.mjs';
import { validateTaskGraph, validateCompletion, planningSummary, taskBlockers } from '../src/modules/projects/planning.mjs';
import { projectSnapshot } from '../src/modules/workspace/project-snapshot.mjs';
const task = (id, fields = {}) => normalizeTask({id, title:id, ...fields});
test('planning metadata round trips and deduplicates dependencies', () => {
  const t = task('a', {kind:'milestone', parentId:'b', dependsOn:['c','c',null], phase:'Testing'});
  assert.deepEqual(normalizeTask(t), t);
  assert.deepEqual(t.dependsOn, ['c']);
  assert.equal(t.kind, 'milestone');
  assert.equal(t.phase, 'Testing');
});
test('graph rejects missing and self references', () => {
  assert.match(validateTaskGraph([task('a',{parentId:'missing'})]), /reference/);
  assert.match(validateTaskGraph([task('a',{dependsOn:['a']})]), /itself/);
});
test('graph rejects dependency, hierarchy and mixed cycles', () => {
  assert.match(validateTaskGraph([task('a',{dependsOn:['b']}),task('b',{dependsOn:['a']})]), /circular/);
  assert.match(validateTaskGraph([task('a',{parentId:'b'}),task('b',{parentId:'a'})]), /circular/);
  assert.match(validateTaskGraph([task('a'),task('b',{parentId:'a',dependsOn:['a']})]), /circular/);
  assert.equal(validateTaskGraph([task('a'),task('b',{parentId:'a'}),task('c',{dependsOn:['a']})]), '');
});
test('completion requires children and prerequisites; reopening is guarded', () => {
  const a = task('a',{dependsOn:['b']}), b = task('b'), c = task('c',{parentId:'a'});
  assert.deepEqual(taskBlockers(a,[a,b,c]).map(t=>t.id), ['b','c']);
  assert.match(validateCompletion([a,b,c],[{...a,status:'Done'},b,c]), /Complete/);
  const done = [a,b,c].map(t=>({...t,status:'Done'}));
  assert.equal(validateCompletion([a,b,c],done),'');
  assert.match(validateCompletion(done,[done[0],b,done[2]]), /Complete/);
});
test('summary counts overdue, blocked, milestones and progress', () => {
  const tasks = [task('a',{kind:'milestone',dependsOn:['b'],dueDate:'2026-01-01'}),task('b'),task('c',{status:'Done'})];
  const s = planningSummary(tasks,'2026-02-01');
  assert.deepEqual([s.total,s.done,s.progress,s.blocked,s.overdue,s.milestones.length],[3,1,33,1,1,1]);
});
test('workspace snapshot includes milestone and prerequisite metadata', () => {
  let i=0; const blocks=projectSnapshot({category:'Personal',tasks:[task('a',{kind:'milestone',dependsOn:['b'],phase:'Testing'}),task('b')]},()=>String(++i));
  assert.ok(blocks.some(b=>b.text.includes('Milestone: a (Testing)') && b.text.includes('prerequisites: b')));
});

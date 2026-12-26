import test from 'node:test';
import assert from 'node:assert/strict';
import {roadmaps,lessonById,prerequisites,ready,nextTopic,graphLayout} from '../src/modules/academy/roadmaps.mjs';
import {patternLessons} from '../src/modules/academy/pattern-lessons.mjs';
import {lessons,problems} from '../src/modules/academy/curriculum.mjs';
test('Eight distinct tracks cover every lesson without duplicate IDs within a track',()=>{
 assert.equal(roadmaps.length,8);assert.equal(new Set(roadmaps.map(r=>r.id)).size,8);
 const covered=new Set(roadmaps.flatMap(r=>r.ids));
 for(const r of roadmaps)assert.equal(new Set(r.ids).size,r.ids.length);
 for(const l of lessons)assert.ok(covered.has(l.id),l.id);
});
test('Every prerequisite and linked problem resolves against the shared catalog',()=>{
 const ids=new Set(problems.map(p=>p.id));
 for(const l of lessons)for(const p of prerequisites(l.id))assert.ok(lessonById[p],p);
 for(const l of patternLessons){for(const p of l.problemIds)assert.ok(ids.has(p),p);assert.equal(lessonById[l.id].problems.length,l.problemIds.length);}
});
test('Every track has acyclic prerequisite closure with nonoverlapping nodes and forward edges',()=>{
 for(const r of roadmaps){const graph=graphLayout(r.ids), byId=new Map(graph.nodes.map(n=>[n.id,n]));assert.equal(byId.size,graph.nodes.length);for(const n of graph.nodes){assert.ok(lessonById[n.id]);assert.ok(n.x+216<=graph.width&&n.y+64<=graph.height);for(const p of prerequisites(n.id))assert.ok(byId.has(p));}for(const e of graph.edges)assert.ok(byId.get(e.from).x<byId.get(e.to).x);const positions=new Set(graph.nodes.map(n=>`${n.x}:${n.y}`));assert.equal(positions.size,graph.nodes.length);}
});
test('Recommendations honor shared prerequisite completion',()=>{
 assert.equal(ready('list-cycle',{}),false);const records={'linked-list':{status:'Completed'}};assert.equal(ready('list-cycle',records),true);assert.equal(nextTopic(['list-cycle'],records),'list-cycle');records['list-cycle']={status:'Completed'};assert.equal(nextTopic(['list-cycle'],records),null);
});
test('New lessons contain original examples and self checks',()=>{
 assert.equal(patternLessons.length,25);for(const l of patternLessons)for(const k of ['concept','pattern','pitfall','complexity','code','trace','question','answer'])assert.ok(l[k],`${l.id}:${k}`);
});

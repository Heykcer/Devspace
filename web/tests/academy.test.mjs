import test from 'node:test';
import assert from 'node:assert/strict';
import {curriculum,lessons,problems} from '../src/modules/academy/curriculum.mjs';
import {structures} from '../src/modules/academy/structures.mjs';
import {sheets} from '../src/modules/academy/sheets.mjs';
test('Unique stable identities and valid lesson references',()=>{
 assert.equal(new Set(lessons.map(l=>l.id)).size,lessons.length);
 assert.equal(new Set(problems.map(p=>p.id)).size,problems.length);
 const ids=new Set(problems.map(p=>p.id));
 for(const l of lessons)for(const p of l.problems)assert.ok(ids.has(p.id));
 assert.ok(curriculum[1].lessons.some(l=>l.id==='linked-list'));
});
test('External links use allowed HTTPS hosts and valid sheet IDs',()=>{
 const domains=['leetcode.com','cses.fi','atcoder.jp'];const sheetIds=new Set(sheets.map(s=>s[0]));
 for(const p of problems){const u=new URL(p.url);assert.equal(u.protocol,'https:');assert.ok(domains.includes(u.hostname));assert.ok(p.id.length<=100);for(const s of p.sheets)assert.ok(sheetIds.has(s));}
});
test('Data structure topics include learning material and self-checks',()=>{
 for(const l of structures)for(const k of ['concept','pattern','pitfall','complexity','code','trace','question','answer'])assert.ok(l[k]);
});

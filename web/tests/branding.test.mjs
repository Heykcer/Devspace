import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sessionTokenParts,DUMMY_PASSWORD_HASH} from '../src/core/security-rules.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('brand manifest and lockfile agree without dependency changes',()=>{const manifest=JSON.parse(read('../package.json')),lock=JSON.parse(read('../package-lock.json'));assert.equal(manifest.name,'codekaisen-web');assert.equal(lock.name,manifest.name);assert.equal(lock.packages[''].name,manifest.name);assert.deepEqual(lock.packages[''].dependencies,manifest.dependencies);});
test('legacy storage and session identifiers remain compatible',()=>{assert.match(read('../src/core/auth.js'),/devspace_session/);assert.match(read('../src/core/request-origin.mjs'),/devspace_session/);assert.match(read('../src/modules/workspace/collaboration.mjs'),/devspace:draft:v1:/);assert.match(read('../public/offline-drafts.js'),/devspace:draft:v1:/);});
test('session parser rejects extra segments, oversized and malformed signatures',()=>{const good='abc.'+'a'.repeat(43);assert.deepEqual(sessionTokenParts(good),good.split('.'));for(const x of [null,{},good+'.extra','a.b','a'.repeat(4096)+'.'+'a'.repeat(43),'abc.'+'a'.repeat(42)+'!'])assert.equal(sessionTokenParts(x),null);assert.match(DUMMY_PASSWORD_HASH,/^[a-f0-9]{32}:[a-f0-9]{128}$/);});

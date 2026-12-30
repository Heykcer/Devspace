import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const src = fileURLToPath(new URL('../src/', import.meta.url));
const read = p => readFileSync(join(src, p), 'utf8');
test('feature page entry points delegate to existing modules', () => {
  for (const [route, target] of Object.entries({projects:'projects/Projects.jsx','code-lab':'code-lab/CodeLab.jsx',profile:'account/ProfilePage.jsx','account-security':'account/AccountSecurityPage.jsx'})) {
    assert.ok(read(`app/${route}/page.jsx`).includes(`@/modules/${target}`));
    assert.ok(existsSync(join(src, 'modules', target)));
  }
});
test('projects API retains all four HTTP methods', () => {
  assert.match(read('app/api/projects/route.js'), /export \{ GET, POST, PATCH, DELETE \}/);
  for (const method of ['GET','POST','PATCH','DELETE']) assert.ok(read('modules/projects/server/handlers.js').includes(`export async function ${method}(`));
});
test('explicit relative and alias source imports resolve', () => {
  function walk(dir) {
    for (const item of readdirSync(dir,{withFileTypes:true})) {
      const file=join(dir,item.name);
      if(item.isDirectory()) { walk(file); continue; }
      if(!/\.(js|jsx|mjs)$/.test(file)) continue;
      for(const match of readFileSync(file,'utf8').matchAll(/(?:\bfrom\s*|\bimport\s*)['"]((?:@\/|\.\.?\/)[^'"]+)['"]/g)) {
        const target=match[1].startsWith('@/')?join(src,match[1].slice(2)):resolve(dirname(file),match[1]);
        assert.ok([target, ...['.js','.jsx','.mjs'].map(ext=>target+ext)].some(existsSync), `${file}: ${match[1]}`);
      }
    }
  }
  walk(src);
});

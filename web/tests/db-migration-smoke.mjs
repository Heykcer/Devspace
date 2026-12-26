// Real PostgreSQL test. Use a disposable database, never a production database.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
if(process.env.DEVSPACE_INTEGRATION!=='1'||!process.env.DATABASE_URL||!new URL(process.env.DATABASE_URL).pathname.endsWith('_test'))throw Error('Set DEVSPACE_INTEGRATION=1 and DATABASE_URL to a disposable database ending in _test');
process.env.RATE_LIMIT_BACKEND='postgres';
const {getSequelize}=await import('../src/core/db.js');
await import('../src/core/models/index.js');
const {migrate,assertSchema}=await import('../src/core/migrations.mjs');
const {checkRateLimit}=await import('../src/core/rate-limit.js');
const db=getSequelize();
try{
 await Promise.all([migrate(db),migrate(db)]);await assertSchema(db);await migrate(db);await assertSchema(db);
 const req=new Request('http://localhost:3000/api/test'),keyPrefix='migration-test-'+randomUUID();
 const results=await Promise.all(Array.from({length:12},()=>checkRateLimit(req,{keyPrefix,limit:3,windowMs:60000})));
 assert.equal(results.filter(r=>r.allowed).length,3,'Only three parallel requests may pass');
 assert.equal(results.filter(r=>!r.allowed&&r.retryAfterSec>0).length,9);
 console.log('Real PostgreSQL migration and concurrent shared limiter smoke passed.');
}finally{await db.close();}

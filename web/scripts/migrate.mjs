import {loadEnvFile} from 'node:process';
import {existsSync} from 'node:fs';
if(existsSync('.env.local'))loadEnvFile('.env.local');
if(!process.env.DATABASE_URL)throw Error('DATABASE_URL is required');
await import('../src/core/models/index.js');
const {getSequelize}=await import('../src/core/db.js');
const {migrate}=await import('../src/core/migrations.mjs');
const db=getSequelize();
try{await migrate(db);console.log('Schema migrations applied successfully.');}finally{await db.close();}

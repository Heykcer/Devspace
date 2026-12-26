import test from 'node:test';
import assert from 'node:assert/strict';
import {databasePool,rateBucket} from '../src/core/runtime-rules.mjs';
test('serverless pool starts with no idle minimum and defaults to five in production',()=>{assert.deepEqual(databasePool({NODE_ENV:'production'}),{max:5,min:0,acquire:15000,idle:10000});assert.equal(databasePool({DB_POOL_MAX:'3'}).max,3);});
test('invalid pool configuration is rejected',()=>{for(const value of ['0','21','NaN','1.5','-1'])assert.throws(()=>databasePool({DB_POOL_MAX:value}));});
test('authenticated buckets are account-specific and ignore untrusted headers',()=>{const h=new Headers({'x-client-ip':'1.2.3.4'});assert.equal(rateBucket('academy',h,'x-client-ip','a'),'academy:account:a');assert.notEqual(rateBucket('academy',h,'x-client-ip','a'),rateBucket('academy',h,'x-client-ip','b'));assert.equal(rateBucket('academy',h,undefined),'academy:network:shared');assert.throws(()=>rateBucket('academy',h,undefined,''));});

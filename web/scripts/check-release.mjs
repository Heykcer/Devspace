import {readFileSync} from 'node:fs';
import {supportedNext} from '../src/core/release-rules.mjs';
const installed=JSON.parse(readFileSync('node_modules/next/package.json','utf8')).version;
if(!supportedNext(installed)){console.error(`Next.js ${installed} fails the December 2026 release security floor. Update the lockfile using npm install --save-exact next@15.5.31 (or a newer supported secure release), run npm audit and rebuild.`);process.exitCode=1;}else console.log(`Next.js ${installed} meets the recorded security floor. Check current advisories and npm audit separately.`);

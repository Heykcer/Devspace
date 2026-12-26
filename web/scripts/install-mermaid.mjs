// Run after installing a reviewed Mermaid package. Do not fetch runtime scripts from a CDN.
import {mkdir,copyFile,readFile} from 'node:fs/promises';
const pkg=JSON.parse(await readFile('node_modules/mermaid/package.json','utf8'));
if(pkg.name!=='mermaid')throw Error('Install the official mermaid npm package first');
await mkdir('public/vendor',{recursive:true});
await copyFile('node_modules/mermaid/dist/mermaid.min.js','public/vendor/mermaid.min.js');
await copyFile('node_modules/mermaid/LICENSE','public/vendor/mermaid-LICENSE.txt').catch(()=>console.warn('Check and retain upstream license from the installed package.'));
console.log('Local Mermaid browser bundle installed:',pkg.version);

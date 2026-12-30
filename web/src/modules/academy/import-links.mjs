import {createHash} from 'node:crypto';
// User-provided link metadata only. No automated access to copyrighted problem statements.
export function canonicalProblemLink(raw){
 if(typeof raw!=='string'||raw.length>500)throw Error('Invalid problem URL');
 const u=new URL(raw.trim());if(u.protocol!=='https:'||u.username||u.password||u.port)throw Error('Use a public HTTPS problem link');
 const host=u.hostname.toLowerCase().replace(/^www\./,''),path=u.pathname.replace(/\/$/,'');let m;
 const make=(id,platform,url,title)=>({id,platform,url,title});
 if(host==='leetcode.com'&&(m=/^\/problems\/([a-z0-9][a-z0-9-]{0,94})(?:\/(?:description|solutions|submissions))?$/.exec(path)))return make('lc-'+m[1],'LeetCode','https://leetcode.com/problems/'+m[1]+'/',m[1].replace(/-/g,' '));
 if(host==='codeforces.com'&&(m=/^\/problemset\/problem\/([1-9][0-9]{0,8})\/([A-Z][A-Z0-9]{0,5})$/.exec(path)||/^\/contest\/([1-9][0-9]{0,8})\/problem\/([A-Z][A-Z0-9]{0,5})$/.exec(path)))return make(`cf-${m[1]}-${m[2]}`,'Codeforces',`https://codeforces.com/problemset/problem/${m[1]}/${m[2]}`,`Codeforces ${m[1]}${m[2]}`);
 if(host==='cses.fi'&&(m=/^\/problemset\/task\/([1-9][0-9]{0,8})$/.exec(path)))return make('cses-'+m[1],'CSES',`https://cses.fi/problemset/task/${m[1]}/`,`CSES ${m[1]}`);
 if(host==='atcoder.jp'&&(m=/^\/contests\/([a-zA-Z0-9_-]{1,70})\/tasks\/([a-zA-Z0-9_-]{1,70})$/.exec(path))){const url=`https://atcoder.jp${path}`;return make(m[1]==='dp'&&/^dp_[a-z]$/.test(m[2])?'atcoder-dp-'+m[2].slice(-1):'import-'+createHash('sha256').update(url).digest('hex'),'AtCoder',url,m[2]);}
 if(host==='takeuforward.org'&&/^\/(?:data-structure|plus\/dsa\/problems|plus\/dsa\/)[a-zA-Z0-9_\-/]+$/.test(path)){const url=`https://${host}${path}`;return make('import-'+createHash('sha256').update(url).digest('hex'),'takeUforward',url,path.split('/').at(-1).replace(/-/g,' '));}
 if((host==='open.kattis.com'||host==='icpc.kattis.com')&&(m=/^\/problems\/([a-z0-9_-]{1,100})$/.exec(path))){const url=`https://${host}${path}`;return make('import-'+createHash('sha256').update('kattis:'+m[1]).digest('hex'),'Kattis',url,m[1]);}
 if(host==='geeksforgeeks.org'&&(m=/^\/problems\/([a-z0-9-]{1,120})(?:\/1)?$/.exec(path))){const url=`https://${host}/problems/${m[1]}/1`;return make('import-'+createHash('sha256').update(url).digest('hex'),'GeeksforGeeks',url,m[1].replace(/-/g,' '));}
 if(host==='codechef.com'&&(m=/^\/problems\/([A-Z0-9_]{1,40})$/.exec(path))){const url=`https://${host}/problems/${m[1]}`;return make('import-'+createHash('sha256').update(url).digest('hex'),'CodeChef',url,m[1]);}
 throw Error('Unsupported problem URL');
}
export function parseSheet(text,known=new Map()){
 if(typeof text!=='string'||text.length>500000)throw Error('Link list is too large');
 const lines=text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(!lines.length||lines.length>1000)throw Error('Provide 1–1000 URLs, one per line');const items=new Map(),rejected=[];
 for(const [i,line] of lines.entries()){try{const p=canonicalProblemLink(line);if(!items.has(p.id)){const official=known.get(p.id);items.set(p.id,official?{id:official.id,title:official.title,platform:official.platform,url:official.url}:p);}}catch{rejected.push(i+1);}}
 if(rejected.length)throw Error('Invalid or unsupported links on lines '+rejected.slice(0,20).join(', ')+(rejected.length>20?'…':''));return [...items.values()];
}

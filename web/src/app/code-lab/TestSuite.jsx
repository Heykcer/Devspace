'use client';
import {useState,useRef,useEffect} from 'react';
import {parseSuite,suiteSummary} from '@/modules/academy/test-suite.mjs';
const example=JSON.stringify([{input:'2 3\n',expected:'5\n'},{input:'-2 2\n',expected:'0\n'}],null,2);
export default function TestSuite({language,code,disabled,onBusy}){
 const [text,S]=useState(example),[results,R]=useState([]),[total,T]=useState(0),[busy,B]=useState(false),[error,E]=useState('');const controller=useRef(null);
 useEffect(()=>()=>controller.current?.abort(),[]);
 async function run(){let cases;try{cases=parseSuite(text);}catch(e){E(e.message);return;}const abort=new AbortController();controller.current=abort;B(true);onBusy(true);R([]);T(cases.length);E('');
  async function request(url,options){const res=await fetch(url,{...options,signal:abort.signal,cache:'no-store'});const data=await res.json();if(!res.ok)throw Error(data.error||`Request failed (${res.status})`);return data;}
  try{for(const test of cases){if(abort.signal.aborted)break;const {ticket}=await request('/api/judge',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({language,code,...test,compare:true})});let result;for(let i=0;i<20;i++){await new Promise(resolve=>setTimeout(resolve,3000));if(abort.signal.aborted)break;result=await request('/api/judge?'+new URLSearchParams({ticket}));if(!result.pending)break;}if(abort.signal.aborted)break;if(!result||result.pending)throw Error('Runner timed out; remaining cases were not submitted.');R(old=>[...old,result]);}}
  catch(e){if(!abort.signal.aborted)E(e.message);}finally{B(false);onBusy(false);controller.current=null;}}
 const summary=suiteSummary(results,total);
 return <section className="ds-panel space-y-3"><h2>Multi-case test suite</h2><p className="ds-muted">Run up to five user-authored tests sequentially using the current source code. Results are not official judge submissions. Cancelling stops future requests, not jobs already submitted.</p><textarea className="ds-field font-mono" aria-label="Test cases JSON" rows={9} value={text} disabled={busy} onChange={e=>S(e.target.value)} maxLength={170000}/><div className="flex gap-2"><button className="ds-button" disabled={busy||disabled||!code.trim()} onClick={run}>Run suite</button>{busy&&<button className="secondary-action" onClick={()=>controller.current?.abort()}>Cancel</button>}</div>{error&&<p role="alert">{error}</p>}{total>0&&<p role="status">{summary.passed}/{total} passed · {summary.finished} finished {summary.allPassed?'· All supplied cases passed':''}</p>}{results.map((r,i)=><details key={i}><summary>Case {i+1}: {r.status}</summary><pre className="whitespace-pre-wrap">{r.stdout}</pre><pre className="whitespace-pre-wrap">{r.stderr||r.compileOutput}</pre></details>)}</section>;
}

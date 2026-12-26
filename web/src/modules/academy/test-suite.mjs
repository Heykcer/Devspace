// User-authored public test cases, never official hidden tests.
export function parseSuite(text){
 const data=JSON.parse(text);if(!Array.isArray(data)||!data.length||data.length>5)throw Error('Provide 1–5 test cases.');
 return data.map((t,i)=>{if(!t||typeof t.input!=='string'||typeof t.expected!=='string'||new TextEncoder().encode(t.input).length>16000||new TextEncoder().encode(t.expected).length>16000)throw Error(`Invalid case ${i+1}: input and expected must be strings of at most 16 KB.`);return {input:t.input,expected:t.expected};});
}
export function suiteSummary(results,total){const passed=results.filter(r=>r.statusId===3).length;return {passed,total,finished:results.length,allPassed:results.length===total&&passed===total};}

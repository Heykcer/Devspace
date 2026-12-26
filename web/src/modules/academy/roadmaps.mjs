import {lessons} from './curriculum.mjs';
// Each ID is an existing shared lesson, not a separate progress record.
const dependencies = {
 loops:['io'],complexity:['loops'],stl:['loops'], 'arrays-hashing':['stl'],'string-ds':['stl'],matrix:['arrays-hashing'],'linked-list':['loops'],'stack-ds':['stl'],'queue-ds':['stl'],'map-ds':['stl'],'sorting-ds':['arrays-hashing'],bits:['loops'],prefix:['arrays-hashing'], 'two-pointers':['sorting-ds'],window:['two-pointers'],binary:['sorting-ds'],greedy:['sorting-ds'],hash:['prefix','map-ds'],stack:['stack-ds'],backtrack:['loops','complexity'],'binary-tree':['linked-list'],heap:['stl'],'graph-ds':['arrays-hashing'],trie:['string-ds','binary-tree'],intervals:['sorting-ds'],bfs:['graph-ds','queue-ds'],topo:['bfs'],shortest:['bfs','heap'],dsu:['graph-ds'],trees:['bfs','binary-tree'],lca:['trees'],scc:['bfs'],dp:['complexity'],knapsack:['dp'],'grid-dp':['dp','matrix'],'interval-dp':['dp'],lis:['dp','binary'],mod:['loops'],number:['mod'],combinatorics:['number'],fenwick:['prefix','bits'],segment:['prefix','binary-tree'],strings:['string-ds'],geometry:['complexity'],flow:['shortest','bfs'],'advanced-dp':['dp','bits'],'tree-advanced':['trees','segment'],sparse:['prefix','bits'],treap:['binary-tree'],persistent:['segment'],hld:['tree-advanced','lca'],centroid:['trees'],specialized:['segment','binary'], 'advanced-study':['flow','advanced-dp','hld'],contest:['complexity'],team:['contest'],
 'array-rotation':['arrays-hashing'],kadane:['arrays-hashing'], 'merge-intervals':['intervals'], 'matrix-transform':['matrix'],'list-reverse':['linked-list'],'list-cycle':['linked-list'],'list-merge':['linked-list','sorting-ds'],brackets:['stack-ds'],rpn:['stack-ds'],monoqueue:['queue-ds','window'],'tree-build':['binary-tree','map-ds'],'tree-path':['trees','dp'],'top-k':['heap'], 'subset-pattern':['backtrack'],'permutation-pattern':['backtrack'],'constraint-search':['subset-pattern'],'xor-pattern':['bits'],'bit-count':['bits'],lcs:['grid-dp'],'palindrome-dp':['string-ds','two-pointers'],'digit-dp':['dp','number'],crt:['number'],'stress-test':['complexity'],'icpc-workflow':['team','stress-test'],'cf-ladder':['contest','stress-test'],
};
export const lessonById = Object.fromEntries(lessons.map(l=>[l.id,l]));
export const prerequisites = id => dependencies[id] || [];
const rows = [
 ['zero','Programming from Zero','Compile, trace, debug and choose containers.','io loops complexity stl arrays-hashing string-ds sorting-ds bits stress-test'],
 ['structures','Data Structure Mastery','From linear containers to persistent trees.','arrays-hashing string-ds matrix linked-list stack-ds queue-ds map-ds binary-tree heap graph-ds trie intervals dsu fenwick segment sparse treap persistent hld centroid specialized'],
 ['patterns','Every DSA Pattern','Recognize techniques before selecting an algorithm.','array-rotation kadane prefix two-pointers window binary hash merge-intervals matrix-transform list-reverse list-cycle list-merge brackets rpn stack monoqueue tree-build tree-path top-k subset-pattern permutation-pattern constraint-search xor-pattern bit-count greedy lcs palindrome-dp digit-dp'],
 ['algorithms','Algorithm Mastery','Traversal, optimization, strings and advanced queries.','sorting-ds binary greedy backtrack bfs topo shortest dsu trees lca scc dp knapsack grid-dp interval-dp lis lcs digit-dp fenwick segment strings flow advanced-dp tree-advanced hld centroid advanced-study'],
 ['math','Competitive Mathematics','Arithmetic, counting, bit operations and geometry.','bits xor-pattern bit-count mod number combinatorics crt geometry'],
 ['codeforces','Codeforces Progression','Practice by rating and review missed tasks.','complexity sorting-ds prefix binary greedy number dp shortest stress-test cf-ladder advanced-study'],
 ['icpc','ICPC Championship','Individual skills, team workflows and advanced practice.','io loops complexity stl prefix binary greedy bfs shortest dsu trees dp number combinatorics strings geometry segment flow advanced-dp stress-test contest team icpc-workflow advanced-study'],
 ['placement','Placement Preparation','Striver-aligned foundations and interview patterns.','arrays-hashing string-ds sorting-ds linked-list list-reverse list-cycle stack-ds queue-ds hash two-pointers window binary merge-intervals brackets heap binary-tree tree-build trie bfs subset-pattern dp knapsack lis lcs'],
];
export const roadmaps=rows.map(([id,title,description,ids])=>({id,title,description,ids:ids.split(' ')}));
export function ready(id,records){return prerequisites(id).every(p=>records[p]?.status==='Completed')}
export function nextTopic(ids,records){return ids.find(id=>records[id]?.status!=='Completed'&&ready(id,records))||null}
// Include prerequisite closure so no visible node is blocked by an inaccessible dependency.
export function graphLayout(ids){
 const all=new Set();function visit(id){if(all.has(id))return;all.add(id);for(const p of prerequisites(id))visit(p)}ids.forEach(visit);
 const levels=new Map();const visiting=new Set();function depth(id){if(levels.has(id))return levels.get(id);if(visiting.has(id))throw Error('Cyclic prerequisites');visiting.add(id);const d=Math.max(-1,...prerequisites(id).map(depth))+1;visiting.delete(id);levels.set(id,d);return d}
 const columns=[];for(const id of all){const d=depth(id);(columns[d]??=[]).push(id)}
 const nodes=columns.flatMap((col,x)=>col.map((id,y)=>({id,x:24+x*248,y:24+y*92,extra:!ids.includes(id)})));
 return {nodes,edges:nodes.flatMap(n=>prerequisites(n.id).map(from=>({from,to:n.id}))),width:Math.max(1,columns.length)*248+24,height:Math.max(1,...columns.map(c=>c.length))*92+24};
}

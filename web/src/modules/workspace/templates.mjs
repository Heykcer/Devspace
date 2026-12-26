export const templates=[
 {name:'Product requirements',blocks:[['heading','Problem and target users'],['text','Describe the problem, evidence and desired outcome.'],['heading','Scope and requirements'],['todo','Define measurable acceptance criteria'],['heading','Risks and dependencies'],['heading','Release and success metrics']]},
 {name:'Architecture decision record',blocks:[['heading','Context'],['text','Describe the decision and constraints.'],['heading','Options considered'],['heading','Decision'],['heading','Consequences and verification']]},
 {name:'SDLC project checklist',blocks:[['heading','Discovery'],['todo','Validate problem and feasibility'],['heading','Planning'],['todo','Approve requirements and scope'],['heading','Design'],['todo','Review architecture, security and UX'],['heading','Implementation'],['todo','Complete reviewed changes'],['heading','Verification'],['todo','Execute acceptance and regression tests'],['heading','Release'],['todo','Verify deployment, rollback and monitoring']]},
 {name:'API specification',blocks:[['heading','Endpoint and purpose'],['code','GET /api/resource'],['heading','Authentication and permissions'],['heading','Request and validation'],['heading','Response and errors'],['heading','Test cases']]},
 {name:'ICPC contest retrospective',blocks:[['heading','Contest summary'],['heading','Solved and unsolved problems'],['heading','Mistakes and time allocation'],['todo','Upsolve missed problems'],['heading','Next training goals']]}
];
export const snippets=[
 {name:'C++ binary search (lower bound)',code:'int lo = 0, hi = (int)a.size();\nwhile (lo < hi) {\n    int mid = lo + (hi - lo) / 2;\n    if (a[mid] < target) lo = mid + 1;\n    else hi = mid;\n}\n// lo is first index with a[lo] >= target, or a.size().'},
 {name:'C++ BFS (unweighted distances)',code:'vector<int> dist(n, -1);\nqueue<int> q;\ndist[s] = 0; q.push(s);\nwhile (!q.empty()) {\n    int u = q.front(); q.pop();\n    for (int v : adj[u]) if (dist[v] == -1) {\n        dist[v] = dist[u] + 1; q.push(v);\n    }\n}'},
 {name:'C++ disjoint set union',code:'struct DSU {\n vector<int> p, sz;\n DSU(int n): p(n), sz(n,1) { iota(p.begin(),p.end(),0); }\n int find(int x) { return p[x]==x ? x : p[x]=find(p[x]); }\n bool unite(int a,int b) {\n  a=find(a); b=find(b); if(a==b) return false;\n  if(sz[a]<sz[b]) swap(a,b); p[b]=a; sz[a]+=sz[b]; return true;\n }\n};'},
 {name:'JavaScript fetch JSON',code:'async function getJSON(url) {\n  const response = await fetch(url);\n  if (!response.ok) throw new Error(`HTTP ${response.status}`);\n  return response.json();\n}'},
 {name:'Python frequency counter',code:'from collections import Counter\ncounts = Counter(items)\nfor item, frequency in counts.items():\n    print(item, frequency)'}
];

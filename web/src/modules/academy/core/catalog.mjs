// Stable catalog identifiers are separate from existing lesson/problem progress IDs.
const definitions=[
 ['dsa','DSA & Programming',['Programming','Data Structures','Traditional DSA','Pattern-wise DSA','Reverse Learning DSA','Competitive Programming','Problem Sheets','Algorithm Mastery','Interview DSA']],
 ['system-design','System Design',['Fundamentals','Low-Level Design','High-Level Design','Architecture Patterns','Case Studies','Design Interviews']],
 ['databases','Database Engineering',['DBMS Fundamentals','SQL Mastery','Relational Databases','NoSQL Databases','Advanced Databases','Database Design']],
 ['tcs','TCS Preparation',['TCS NQT','TCS CodeVita','TCS Ninja','TCS Digital','TCS Prime','Mock Assessments']],
 ['placement','Placement Preparation',['Placement Roadmap','Company-wise Preparation','Technical Interviews','Online Assessments','HR Interviews','Career Toolkit','Mock Interviews']],
 ['aptitude','Aptitude & Reasoning',['Quantitative Aptitude','Logical Reasoning','Verbal Ability','Data Interpretation','Advanced Aptitude','Timed Practice']],
 ['cs-fundamentals','Computer Science Fundamentals',['Operating Systems','Computer Networks','Computer Architecture','Theory of Computation','Compiler Design','Software Engineering']],
 ['development','Software Development',['Frontend Development','Backend Development','Full-Stack Development','Mobile Development','Software Testing','Developer Tools','Practical Projects']],
 ['cybersecurity','Cybersecurity',['Security Fundamentals','Networking & Linux','Ethical Hacking','Application Security','Blue Team','Digital Forensics','Certification Preparation']],
 ['ai-data-science','AI & Data Science',['Python & Mathematics','Data Analytics','Machine Learning','Deep Learning','Generative AI','MLOps','AI Projects']],
 ['cloud-devops','Cloud & DevOps',['Cloud Fundamentals','Cloud Platforms','Containers','Infrastructure as Code','DevOps Engineering','Observability','Cloud Security']],
 ['gate','GATE Preparation',['Engineering Mathematics','Discrete Mathematics','Core CSE Subjects','General Aptitude','Previous Year Questions','Test Series','Revision Planning']]
];
export const validSlug=value=>typeof value==='string'&&value.length<=100&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const seedTracks=definitions.map(([id,title],position)=>({id,title,position,published:true}));
export const seedPaths=definitions.flatMap(([trackId,,titles])=>titles.map((title,position)=>({id:`${trackId}-${slug(title)}`,trackId,title,position,published:true})));
// The existing DSA engine is a bridge, not a claim that each planned course is ready.
export const seedCourses=[{id:'existing-dsa',title:'Existing DSA & contest library',description:'Continue the existing curriculum, roadmaps, problem sheets and training tools.',delivery:'legacy-dsa',published:true}];
export const seedPathCourses=[{pathId:'dsa-traditional-dsa',courseId:'existing-dsa',position:0},{pathId:'dsa-competitive-programming',courseId:'existing-dsa',position:0},{pathId:'dsa-problem-sheets',courseId:'existing-dsa',position:0}];
export function buildCatalog(tracks,paths,courses,links){
 const byCourse=new Map(courses.filter(c=>c.published).map(c=>[c.id,c]));
 const sort=(a,b)=>a.position-b.position||a.id.localeCompare(b.id);
 return tracks.filter(t=>t.published).sort(sort).map(t=>({id:t.id,title:t.title,paths:paths.filter(p=>p.published&&p.trackId===t.id).sort(sort).map(p=>({id:p.id,title:p.title,courses:links.filter(l=>l.pathId===p.id&&byCourse.has(l.courseId)).sort((a,b)=>a.position-b.position||a.courseId.localeCompare(b.courseId)).map(l=>{const c=byCourse.get(l.courseId);return {id:c.id,title:c.title,description:c.description,delivery:c.delivery};})}))}));
}

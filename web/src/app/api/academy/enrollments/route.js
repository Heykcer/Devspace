import {AcademyEnrollment,AcademyCourse,AcademyTrack,AcademyPath,AcademyPathCourse,ensureDbReady} from '@/core/models/index.js';
import {getSessionUser} from '@/core/auth.js';
import {checkRateLimit,rateLimitResponse} from '@/core/rate-limit.js';
import {requestOriginAllowed} from '@/core/request-origin.mjs';
import {validSlug,buildCatalog} from '@/modules/academy/core/catalog.mjs';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
async function access(request,write){if(write&&!requestOriginAllowed(request))return {response:json({error:'Cross-origin mutation denied'},403)};const rate=await checkRateLimit(request,{keyPrefix:write?'academy-enroll-write':'academy-enroll-read',limit:60});if(!rate.allowed)return {response:rateLimitResponse(rate.retryAfterSec)};const user=await getSessionUser();if(!user)return {response:json({error:'Sign in first'},401)};await ensureDbReady();return {user};}
export async function GET(request){const a=await access(request,false);if(a.response)return a.response;return json({courseIds:(await AcademyEnrollment.findAll({where:{userId:a.user.id},attributes:['courseId'],raw:true})).map(r=>r.courseId)});}
export async function PUT(request){const a=await access(request,true);if(a.response)return a.response;const data=await request.json().catch(()=>null);if(!validSlug(data?.courseId))return json({error:'Invalid course ID'},400);
 const [tracks,paths,courses,links]=await Promise.all([AcademyTrack,AcademyPath,AcademyCourse,AcademyPathCourse].map(model=>model.findAll({raw:true})));
 const course=buildCatalog(tracks,paths,courses,links).flatMap(t=>t.paths.flatMap(p=>p.courses)).find(c=>c.id===data.courseId);
 if(!course||course.delivery!=='legacy-dsa')return json({error:'Course is not yet available'},404);
 await AcademyEnrollment.findOrCreate({where:{userId:a.user.id,courseId:course.id}});return json({courseId:course.id});}

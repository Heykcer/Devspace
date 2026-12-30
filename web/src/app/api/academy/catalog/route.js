import {AcademyTrack,AcademyPath,AcademyCourse,AcademyPathCourse,ensureDbReady} from '@/core/models/index.js';
import {checkRateLimit,rateLimitResponse} from '@/core/rate-limit.js';
import {buildCatalog} from '@/modules/academy/core/catalog.mjs';
export async function GET(request){
 const rate=await checkRateLimit(request,{keyPrefix:'academy-catalog',limit:60});if(!rate.allowed)return rateLimitResponse(rate.retryAfterSec);
 await ensureDbReady();
 const [tracks,paths,courses,links]=await Promise.all([AcademyTrack,AcademyPath,AcademyCourse,AcademyPathCourse].map(model=>model.findAll({raw:true})));
 return Response.json({tracks:buildCatalog(tracks,paths,courses,links)},{headers:{'Cache-Control':'no-store'}});
}

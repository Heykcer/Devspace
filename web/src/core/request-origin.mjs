export function mutationOriginAllowed({method,origin,expected,fetchSite,sessionCookie}){
 if(['GET','HEAD','OPTIONS'].includes(method))return true;
 if(!expected||fetchSite==='cross-site')return false;
 if(!origin)return !sessionCookie;
 try{
  const allowed=String(expected).split(',').map(s=>s.trim()).filter(Boolean).map(s=>new URL(s).origin);
  return allowed.includes(origin);
 }catch{return false;}
}
export function requestOriginAllowed(request,expected=process.env.APP_ORIGIN||(process.env.NODE_ENV==='production'?'':request.url)){return mutationOriginAllowed({method:request.method,origin:request.headers.get('origin'),expected,fetchSite:request.headers.get('sec-fetch-site'),sessionCookie:/(?:^|;\s*)devspace_session=/.test(request.headers.get('cookie')||'')});}

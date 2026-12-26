export function validateProfile(body) {
  const fields = {displayName:80,email:254,institution:160,institutionDomain:253,country:80,degree:80,branch:100,educationStatus:20,codeforcesHandle:40,leetcodeHandle:60,graduationYear:4,startYear:4};
  const p = {};
  for (const [key,max] of Object.entries(fields)) {
    const value = body[key] ?? '';
    if (typeof value !== 'string' || value.trim().length > max) throw Error(`Invalid ${key}.`);
    p[key] = value.trim();
  }
  p.email = p.email.toLowerCase();
  p.institutionDomain = p.institutionDomain.toLowerCase().replace(/^www\./,'');
  if (!p.displayName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) throw Error('Name and valid email are required.');
  if (!['student','graduate','other'].includes(p.educationStatus)) throw Error('Select education status.');
  if (p.educationStatus === 'student' || p.educationStatus === 'graduate') {
    if (!p.institution || !p.country || !p.degree || !p.branch || !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/.test(p.institutionDomain)) throw Error('Complete education details and enter the official college website domain.');
    const now = new Date().getFullYear();
    if (!/^\d{4}$/.test(p.startYear) || !/^\d{4}$/.test(p.graduationYear) || +p.startYear < 1950 || +p.startYear > now || +p.graduationYear < +p.startYear || +p.graduationYear > now+15 || (p.educationStatus==='student' && +p.graduationYear<now) || (p.educationStatus==='graduate' && +p.graduationYear>now)) throw Error('Check enrollment and graduation years.');
  } else { for (const k of ['institution','institutionDomain','country','degree','branch','startYear','graduationYear']) p[k]=''; }
  return p;
}
export function institutionKey(p) { return p?.educationStatus==='student' && p.institutionDomain && p.institution && Number(p.graduationYear)>=new Date().getFullYear() ? `${p.institutionDomain.toLowerCase()}|${p.institution.trim().toLowerCase().replace(/\s+/g,' ')}|${p.country.trim().toLowerCase()}` : ''; }
export function rosterIssue(profiles) {
  if (profiles.length>3) return 'ICPC roster allows at most three contestants.';
  const keys=profiles.map(institutionKey);
  if (!keys.length || keys.some(k=>!k)) return 'All ICPC contestants must complete a current student profile.';
  if (new Set(keys).size!==1) return 'ICPC contestants must report the same institution, official website domain and country.';
  return '';
}

export function institutionEmailVerified(profile,security){
 if(!institutionKey(profile)||!profile.email||security?.verifiedEmail!==profile.email)return false;
 const domain=profile.email.split('@').at(-1).toLowerCase(),college=profile.institutionDomain.toLowerCase();
 return domain===college||domain.endsWith('.'+college);
}

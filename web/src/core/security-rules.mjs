import crypto from 'node:crypto';
export const tokenDigest = token => crypto.createHash('sha256').update(token).digest('hex');
export const newAccountToken = () => crypto.randomBytes(32).toString('base64url');
export const validAccountToken = token => typeof token==='string' && /^[A-Za-z0-9_-]{43}$/.test(token);
export const validPassword = password => typeof password==='string' && password.length>=8 && password.length<=256;
export const credentialVersion = hash => tokenDigest(hash);
export function tokenUsable(row,email,now=Date.now()) {return !!row && row.email===email && new Date(row.expiresAt).getTime()>now;}
export function trustedOrigin(origin,expected){try{return !!origin && new URL(origin).origin===new URL(expected).origin;}catch{return false;}}

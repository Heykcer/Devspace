// December 15, 2026 security floor for the maintained Next.js 15/16 lines.
// This is a floor, not a guarantee that no newer advisory exists.
export function supportedNext(version){const m=/^(15|16)\.(\d+)\.(\d+)$/.exec(version||'');if(!m)return false;const major=+m[1],minor=+m[2],patch=+m[3];return minor>5||minor===5&&patch>=(major===15?31:2);}

// Reads user-supplied metadata from neetcode-gh/leetcode/.problemSiteData.json.
// The source repository is MIT licensed; no tutorial or solution contents are imported.
export function neetcodeLinks(text){
 if(typeof text!=='string'||text.length>3000000)throw Error('Metadata file exceeds 3 MB.');
 const records=JSON.parse(text);if(!Array.isArray(records))throw Error('Expected an array of problem metadata.');
 const links=new Set();for(const row of records){if(row?.neetcode150!==true)continue;
  const slug=typeof row.link==='string'?row.link.replace(/\/$/,''):'';
  if(!/^[a-z0-9][a-z0-9-]{0,94}$/.test(slug))throw Error('Unsupported problem link in source; check the metadata manually.');
  links.add('https://leetcode.com/problems/'+slug+'/');
 }
 if(links.size!==150)throw Error(`Expected 150 distinct problem links; found ${links.size}. Check the source file and current sheet.`);
 return [...links].join('\n');
}

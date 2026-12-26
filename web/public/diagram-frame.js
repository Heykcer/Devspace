'use strict';
const message=document.getElementById('message'),diagram=document.getElementById('diagram');
let revision=0;
// The parent supplies text only. SVG is displayed as an inert image, never inserted as live markup.
window.addEventListener('message',async event=>{
 if(event.source!==parent||event.origin!==location.origin||event.data?.type!=='devspace-diagram'||typeof event.data.source!=='string')return;
 const n=++revision,source=event.data.source;diagram.replaceChildren();
 if(!window.mermaid){message.textContent='Full Mermaid engine is not installed. Ask the administrator to run the optional setup.';return;}
 if(source.length>50000||/%%\s*\{|^\s*---\s*(?:\r?\n|$)/m.test(source)){message.textContent='Diagram exceeds limits or contains configuration directives. Remove them and retry.';return;}
 try{window.mermaid.initialize({startOnLoad:false,securityLevel:'strict',maxTextSize:50000,maxEdges:300,theme:'default',flowchart:{htmlLabels:false}});const result=await window.mermaid.render('devspace-'+n,source);if(n!==revision)return;const img=document.createElement('img');img.alt='Mermaid diagram';img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(result.svg);diagram.append(img);message.textContent='';img.addEventListener('load',()=>parent.postMessage({type:'devspace-diagram-height',height:Math.min(900,Math.max(160,document.body.scrollHeight+24))},event.origin));}catch(e){if(n===revision)message.textContent='Unable to render diagram: '+String(e?.message||'Invalid syntax').slice(0,500);}
});

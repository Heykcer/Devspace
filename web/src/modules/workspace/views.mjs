const views = {
 docs: {heading:'Workspace',description:'Create pages, organize knowledge and collaborate with your team.',category:'docs',legacyHeading:'Legacy documents'},
 research: {heading:'Research',description:'Use the shared workspace pages for research, citations and reading notes. New pages start with a research template; existing workspace pages remain accessible.',category:'research',legacyHeading:'Legacy research papers',template:'research-review'},
};
export function knowledgeView(view){return view==='research'?views.research:views.docs;}
export function legacyQuery(category,page=1){return new URLSearchParams({category:knowledgeView(category).category,limit:'50',page:String(page)});}

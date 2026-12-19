#!/usr/bin/env node
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = __dirname, out = path.resolve(process.argv[2] || 'public');
const read = f => fs.readFileSync(path.join(root,f), 'utf8');
const write = (f, data) => {const target = path.join(out,f); fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,data);};
const compact = f => JSON.stringify(JSON.parse(read(f)));
const origin = 'https://faithfulco.github.io';
const prefix = '/portfolio/';
const assets = JSON.parse(read('assets.json'));
for(const [id,asset] of Object.entries(assets)) {
  const filename=asset.src;
  assert(/^[A-Za-z0-9-]+\.(png|webp|jpg)$/.test(filename), 'Unrecognised image: '+id);
  write('portfolio/assets/'+filename,fs.readFileSync(path.join(root,'assets',filename)));
  asset.src=prefix+'assets/'+filename;
}
write('portfolio/assets/portrait.jpg',fs.readFileSync(path.join(root,'portrait.jpg')));
const helper = `
const portfolioHref = route => route === 'home' ? '/' : '/portfolio/'+route+'/';
const legacyRoutes = {publications:'research/publications',featured:'projects',talks:'speaking',posts:'blog',skills:'credentials',accomplishments:'awards'};
function currentPortfolioRoute(){
 const p=location.pathname.replace(/\\/+$/,'');
 let hash='';try{hash=decodeURIComponent(location.hash.slice(1));}catch{}
 if (!p && hash && hash!=='main'){
   hash=legacyRoutes[hash]||hash;
   if (allPages.some(x=>x[0]===hash)||hash==='news'||hash==='contact/cv'||hash==='research/publications'||projects.some(x=>'project/'+x.id===hash)||articleList.some(x=>'article/'+x.id===hash))return hash;
 }
 return p.startsWith('/portfolio/')?p.slice('/portfolio/'.length):'home';
}
`;
let app = read('site.js')
.replaceAll('href="#${h}"','href="${portfolioHref(h)}"')
.replaceAll('href="#project/${p.id}"','href="${portfolioHref(\'project/\'+p.id)}"')
.replaceAll("esc(source?a.url:'#project/'+p.id)","esc(source?a.url:portfolioHref('project/'+p.id))")
.replaceAll('href="#projects"','href="/portfolio/projects/"')
.replaceAll('href="#blog"','href="/portfolio/blog/"')
.replace('u.startsWith(\'#\')?`<a href="${esc(u)}">','u.startsWith(\'#\')?`<a href="${esc(portfolioHref(u.slice(1)))}">')
.replace("let hash;try{hash=decodeURIComponent(location.hash.slice(1)||'home');}catch{hash='not-found';}","const hash=currentPortfolioRoute();")
.replace("el.getAttribute('href')==='#'+active","el.getAttribute('href')===portfolioHref(active)")
.replaceAll('Draft for review','Research note')
.replace('Private preview: the information entered here is not stored or transmitted. You can explicitly send the prepared email through your own email application. Direct website delivery will be configured after approval.','Information entered here is not stored or transmitted by this website. You can explicitly send the prepared email through your own email application.')
.replace("window.addEventListener('hashchange',render)","window.addEventListener('hashchange',()=>{if(location.hash!=='#main')render()})");
assert(app.includes('const hash=currentPortfolioRoute()'));
const js = [
  'const portrait='+JSON.stringify(prefix+'assets/portrait.jpg')+';const land='+compact('land.geojson')+';',
  'const assets='+JSON.stringify(assets)+';',
  read('data.js'),read('articles.js'),read('case-studies.js'),
  'const publicEngagement='+compact('engagement.json')+';const citationData='+compact('citations.json')+';',
  helper,app
].join('\n');
write('portfolio/assets/site.js',js);
write('portfolio/assets/site.css',read('site.css'));
const start=js.indexOf("$('#nav').innerHTML=navPages");
assert(start>0);
const elements=new Map();
const dummy=id=>{if(!elements.has(id))elements.set(id,{value:'',innerHTML:'',textContent:'',hidden:false,querySelector:dummy,addEventListener(){}});return elements.get(id);};
const sandbox=vm.createContext({console,Intl,Date,document:{querySelector:dummy,querySelectorAll:()=>[]}});
vm.runInContext(js.slice(0,start),sandbox);
const run=x=>vm.runInContext(x,sandbox);
const pages=JSON.parse(run(`JSON.stringify({home:home(),about:about(),experience:experiencePage(),projects:projectPage(),research:researchPage(),teaching:teaching(),credentials:credentials(),awards:awardsPage(),service:service(),speaking:speaking(),impact:impact(),blog:blog(),contact:contact(),news:head('News','Research, professional and academic updates.')+section('Latest updates',newsRows(news)),...Object.fromEntries(projects.map(p=>['project/'+p.id,projectDetail(p)])),...Object.fromEntries(articleList.map(a=>['article/'+a.id,articlePage(a)]))})`));
assert.equal(Object.keys(pages).length,34);
for(const [route,result,count] of [['projects','projectResults','projectCount'],['research','pubResults','pubCount'],['blog','articleResults','articleCount']]){
 run('bindFilters('+JSON.stringify(route)+')');
 pages[route]=pages[route].replace(new RegExp('(<[^>]+id="'+result+'"[^>]*>)</'),(_,tag)=>tag+dummy('#'+result).innerHTML+'</')
 .replace(new RegExp('(<[^>]+id="'+count+'"[^>]*>)</'),(_,tag)=>tag+dummy('#'+count).textContent+'</');
}
run('bindCitingPapers()');
for(const [id,field] of [['citingResults','innerHTML'],['citingCount','textContent']]){
 pages.impact=pages.impact.replace(new RegExp('(<[^>]+id="'+id+'"[^>]*>)</'),(_,tag)=>tag+dummy('#'+id)[field]+'</');
}
const nav=run("navPages.map(([id,n])=>link(n,id)).join('')+`<div class=\"more\"><button class=\"morebtn\" aria-expanded=\"false\" aria-controls=\"moreMenu\">More ▾</button><div class=\"dropdown\" id=\"moreMenu\">${morePages.map(([id,n])=>link(n,id)).join('')}</div></div>`");
const footer=run("links(profile.links.filter(x=>x[0]!=='Email'))");
const esc=run('esc'), href=run('portfolioHref');
pages['contact/cv']=pages.contact;pages['research/publications']=pages.research;
const sitemap=[];
const titleDefault='Dr Faithful Chiagoziem Onwuegbuche';
const defaultDesc='Machine Learning Research Engineer | AI Security & FinTech | Lecturer';
let template=read('template.html')
.replace(/<meta name="robots"[^>]+>/,'<meta name="robots" content="index,follow">')
.replace(/<div class="preview-note">[\s\S]*?<\/div>/,'')
.replace('<style>__CSS__</style>','<link rel="stylesheet" href="/portfolio/assets/site.css">')
.replace(/<script>[\s\S]*?<\/script>/,'<script defer src="/portfolio/assets/site.js"></script>')
.replaceAll('href="#home"','href="/"').replaceAll('href="#contact/cv"','href="/portfolio/contact/cv/"').replaceAll('href="#contact"','href="/portfolio/contact/"')
.replace('id="nav" aria-label="Main navigation"></nav>','id="nav" aria-label="Main navigation">'+nav+'</nav>')
.replace('id="footerLinks"></div>','id="footerLinks">'+footer+'</div>');
for(const [route,body] of Object.entries(pages)) {
 const canonicalRoute=route==='contact/cv'?'contact':route==='research/publications'?'research':route;
 const canonical=origin+href(canonicalRoute);
 const title=route==='home'?titleDefault:body.match(/<h1>([\s\S]*?)<\/h1>/)[1]+' | Dr Faithful Onwuegbuche';
 const desc=body.match(/<header class="pagehead">[\s\S]*?<p>([\s\S]*?)<\/p>/)?.[1]?.replace(/<[^>]*>/g,'')||esc(defaultDesc);
 const html=template.replace(/<noscript>[\s\S]*?<\/noscript>/,()=>body)
 .replace(/<title>[^<]*<\/title>/,()=>'<title>'+title+'</title>')
 .replace(/(<meta name="description" content=")[^"]*"/,(_,pre)=>pre+desc+'"')
 .replace(/(<meta property="og:title" content=")[^"]*"/,(_,pre)=>pre+title+'"')
 .replace(/(<meta property="og:description" content=")[^"]*"/,(_,pre)=>pre+desc+'"')
 .replace('</head>',`<link rel="canonical" href="${canonical}"><meta property="og:url" content="${canonical}"><link rel="sitemap" type="application/xml" href="/portfolio/sitemap.xml"></head>`);
 assert(html.includes('<h1>')&&!html.includes('Private design preview')&&!html.includes('noindex,nofollow'));
 write((route==='home'?'':('portfolio/'+route+'/'))+'index.html',html);
 if(route===canonicalRoute)sitemap.push(canonical);
}
write('portfolio/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+sitemap.map(u=>'<url><loc>'+u+'</loc></url>').join('\n')+'\n</urlset>\n');
for(const [route,body] of Object.entries(pages)){
 assert(!/href="#(?!main")/.test(body),route+' unresolved hash navigation');
 for(const m of body.matchAll(/(?:href|src)="(\/portfolio\/[^"]+)"/g)){
  const target=path.join(out,m[1].slice(1),m[1].endsWith('/')?'index.html':'');
  assert(fs.existsSync(target),route+' broken link: '+m[1]);
 }
}
assert.equal((pages.projects.match(/<figure class="project-media /g)||[]).length,13);
assert.equal((pages.home.match(/<figure class="project-media /g)||[]).length,4);
console.log('PASS: '+Object.keys(pages).length+' static routes, 13 catalogue thumbnails, 4 featured thumbnails and all portfolio paths resolve.');

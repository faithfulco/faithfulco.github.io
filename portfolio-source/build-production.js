#!/usr/bin/env node
'use strict';
// Static generation for GitHub Pages. This never contacts an external service.
// The same render functions power the offline review and real crawlable HTML.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), crypto = require('node:crypto'), assert = require('node:assert/strict');
const root = __dirname, out = path.resolve(process.argv[2] || 'public');
const publish = process.argv.includes('--publish');
const verify = process.argv.includes('--verify'); // Only local acceptance tests.
if (publish && verify) throw Error('Choose one build mode');
const indexable = publish || verify;
const read = f => fs.readFileSync(path.join(root,f),'utf8');
const readJson = f => JSON.parse(read(f));
const config = readJson('release-config.json');
assert.equal(config.origin,'https://faithfulo.com','Unexpected site origin');
if (publish) {
  assert.equal(config.releaseApproved,true,'Owner approval is required before publication');
  assert(/^\d{4}-\d{2}-\d{2}$/.test(config.publishedDate),'Set the actual publication date');
}
const origin = config.origin;
const formId = config.formspreeId || '';
assert(!formId || /^[a-zA-Z0-9]{5,30}$/.test(formId),'Formspree form ID must be a public, bare form ID');
if (publish && formId) assert.equal(config.formspreeVerified,true,'Verify provider delivery, anti-spam and privacy before enabling');
assert(!config.analytics,'Analytics are intentionally not configured');
const endpoint = (publish && formId) ? 'https://formspree.io/f/'+formId : '';
// Never overlay a deployment on existing output. A new empty directory
// ensures that deleted pages and assets cannot survive a rebuild.
if (fs.existsSync(out)) {
  assert(fs.statSync(out).isDirectory(), 'Output must be a directory');
  assert(fs.readdirSync(out).length === 0, 'Output directory is not empty; choose a fresh directory');
}
const write = (file, data) => { const p=path.join(out,file); fs.mkdirSync(path.dirname(p),{recursive:true}); fs.writeFileSync(p,data); };
const json = x => JSON.stringify(x).replace(/</g,'\\u003c');
const enc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0,12);
const sri = s => 'sha384-'+crypto.createHash('sha384').update(s).digest('base64');
const label = 'Dr Faithful Chiagoziem Onwuegbuche';
const defaultDesc = 'Machine Learning Research Engineer, AI security and FinTech researcher, and lecturer based in Ireland. Explore research, publications, projects and professional experience.';
const manifest = readJson('web-assets/manifest.json');
const src = f => '/assets/portfolio/'+f;
const usedFiles = new Set();
function assetFile(file) {
  assert(/^[A-Za-z0-9.-]+$/.test(file),'Invalid asset path');
  const bytes=fs.readFileSync(path.join(root,'web-assets',file));
  const ext=path.extname(file), name=path.basename(file,ext)+'-'+hash(bytes)+ext;
  write('assets/portfolio/'+name,bytes); usedFiles.add(name); return src(name);
}
const assets = Object.fromEntries(Object.entries(manifest.assets).map(([id,a])=>[id,{...a,src:assetFile(a.src)}]));
const portrait = assetFile(manifest.portrait.src);
const gallery = manifest.gallery.map(a=>({...a,src:assetFile(a.src)}));
const fonts=[['Crimson','CrimsonText-Regular.woff','400','normal'],['Crimson','CrimsonText-Italic.woff','400','italic'],['Crimson','CrimsonText-SemiBold.woff','600','normal'],['DM Sans','DMSans-var.woff','100 1000','normal']].map(([family,file,weight,style])=>({family,url:assetFile(file),weight,style}));
for(const file of ['OFL-CrimsonText.txt','OFL-DMSans.txt'])write('assets/portfolio/'+file,fs.readFileSync(path.join(root,'web-assets',file)));
const social = fs.readFileSync(path.join(root,'social-share.jpg'));
const share = assetFileFromBytes('social-share.jpg',social);
function assetFileFromBytes(name,bytes){ const ext=path.extname(name), file=path.basename(name,ext)+'-'+hash(bytes)+ext;write('assets/portfolio/'+file,bytes);return src(file); }
const favicon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#0F171D"/><text x="32" y="42" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="28" fill="#EDE8DF">FO</text><circle cx="50" cy="16" r="4" fill="#F07B4F"/></svg>';
write('favicon.svg',favicon);
const fontCss=fonts.map(f=>`@font-face{font-family:'${f.family}';src:url('${f.url}') format('woff');font-weight:${f.weight};font-style:${f.style};font-display:swap}`).join('\n');
const css=fontCss+'\n'+read('site.css')+'\n'+read('production.css');
const cssURL=assetFileFromBytes('site.css',css);
const rawData = [read('data.js'),read('experience-details.js'),read('articles.js'),read('case-studies.js')].join('\n');
// In the release, only explicitly approved drafts lose the draft label.
const dataCode = 'const portrait='+json(portrait)+';\nconst assets='+json(assets)+';\nconst galleryData='+json(gallery)+';\n'+rawData+'\nconst publicEngagement='+json(readJson('engagement.json'))+';\nconst formEndpoint='+json(endpoint)+';\nconst approvedArticles='+json(config.approvedArticles)+';';
const dataURL=assetFileFromBytes('content.js',dataCode);
const citation=readJson('citations.json'), land=readJson('land.geojson');
const homeCitation={countryCount:citation.countryCount,institutionCount:citation.institutionCount,retrieved:citation.retrieved,locations:citation.locations.map(x=>({lon:x.lon,lat:x.lat,papers:x.papers.map(()=>1)}))};
const geoURL={home:assetFileFromBytes('home-map.js','const land='+json(land)+';const citationData='+json(homeCitation)+';'),impact:assetFileFromBytes('citation-map.js','const land='+json(land)+';const citationData='+json(citation)+';')};
let app=read('site.js');
const change=(old,replacement)=>{assert(app.includes(old),'Source changed: '+old.slice(0,80));app=app.replace(old,()=>replacement);};
change("const safeHref = u =>", "const previewHref = u =>");
change("const blank = u =>", "const safeHref = u => { const value=String(u??''); if(/^#[a-z0-9/-]+$/i.test(value)) return esc(routeHref(value.slice(1))); if(/^https:\\/\\/[^\\s]+$/i.test(value)||/^mailto:[^\\s]+$/i.test(value)) return esc(value); return '/'; };\nconst blank = u =>");
// Replace literal template hrefs once. Every future link should use safeHref.
app=app.replace(/href="#\$\{([^}]+)\}"/g, 'href="${routeHref($1)}"')
 .replace(/href="#project\/\$\{([^}]+)\}"/g,'href="${routeHref(\'project/\'+$1)}"')
 .replace(/href="#([a-z0-9/-]+)"/g,(_,r)=>`href="${routePath(r)}"`)
 .replace("a.external?safeHref(a.external):'#article/'+a.id","a.external?safeHref(a.external):routeHref('article/'+a.id)")
 .replace("setAttribute('href', '#news/'+item.news)","setAttribute('href', routeHref('news/'+item.news))");
function routePath(route){
 if(route==='home')return '/';
 if(route.startsWith('project/'))return '/projects/'+route.slice(8)+'/';
 if(route.startsWith('article/'))return '/blog/'+route.slice(8)+'/';
 return '/'+route+'/';
}
change("'<span class=\"status draft\">Draft for review</span>'","approvedArticles.includes(a.id) ? '<span class=\"status\">Research note</span>' : '<span class=\"status draft\">Draft for review</span>'");
change(": 'Draft for review'} ·",": approvedArticles.includes(a.id) ? 'Research note' : 'Draft for review'} ·");
// Loading the largest image early improves LCP. Other images remain lazy.
change('width="1000" height="1449"',`width="${manifest.portrait.width}" height="${manifest.portrait.height}" fetchpriority="high" decoding="async"`);
change('width="1000" height="1449" decoding="async"',`width="${manifest.portrait.width}" height="${manifest.portrait.height}" decoding="async"`);
app=app.replaceAll('alt="" aria-hidden="true" draggable="false"','alt="" aria-hidden="true" loading="lazy" decoding="async" draggable="false"')
 .replaceAll('height="${item.height}" alt=','height="${item.height}" loading="lazy" alt=');
change('id="contactForm" class="formbox reveal" novalidate','id="contactForm" class="formbox reveal" method="post" novalidate');
change('<button id="prepareContact"','${formEndpoint?\'<div hidden aria-hidden="true"><label>Leave blank<input name="_gotcha" tabindex="-1" autocomplete="off"></label></div>\':\'\'}<button id="prepareContact"');
change('Review your message before opening it in your email application.',"${formEndpoint?'Review your message before choosing to submit it.':'Review your message before opening it in your email application.'}");
change('Information entered here is not stored or transmitted. You can review your prepared message and send it through your own email application. No CV is publicly downloadable.',"${formEndpoint?'Submitting the enquiry sends your contact details through Formspree to deliver your message.':'Information entered here is not stored or transmitted by the website. You send the prepared email yourself.'} Please avoid sensitive information. No CV is publicly downloadable. ${link('Privacy information','privacy')}.");
const bindStart=app.indexOf('function bindForms('), bindEnd=app.indexOf('function copyFallback',bindStart);
assert(bindStart>0&&bindEnd>bindStart); app=app.slice(0,bindStart)+read('contact-production.js')+'\n'+app.slice(bindEnd);
change("let hash; try { hash = decodeURIComponent(location.hash.slice(1) || 'home'); } catch { hash = 'not-found'; }","const hash = currentRoute();");
change("case 'news': title = 'News'; output = newsPage(); break;","case 'news': title = 'News'; output = newsPage(); break;\n    case 'privacy': title = 'Privacy'; output = privacyPage(); break;");
change("el.getAttribute('href') === '#' + active","el.getAttribute('href') === routeHref(active)");
change("  window.scrollTo({top:0, behavior:'instant'});","  // Preserve the native scroll position for incoming section links.\n  if (location.hash) requestAnimationFrame(() => { let target; try {target=document.getElementById(decodeURIComponent(location.hash.slice(1)));} catch {} if(target){target.classList.add('in');target.scrollIntoView({block:'start'});} });");
change("  document.body.classList.toggle('is-home', route === 'home');","  document.documentElement.classList.add('enhanced');\n  document.body.classList.toggle('is-home', route === 'home');");
// Don't overwrite static page-accurate title and share metadata; these are
// generated by the builder and remain stable for crawlers and sharing.
// Production navigation always uses document navigation (including back/forward).
app=app.replace(/  document.title = route === 'home'[^\n]*\n/,'').replace(/  const desc = \$\('#main .*?\n  document.querySelector\('meta\[name=description\]'\).*?\n  document.querySelector\('meta\[property="og:title"\]'\).*?\n  document.querySelector\('meta\[property="og:description"\]'\).*?\n/,'');
change("a.getAttribute('href') === '#'+(location.hash.slice(1)||'home')","a.getAttribute('href') === routeHref(currentRoute())");
change("location.hash.slice(1).split('/')[0]","currentRoute().split('/')[0]");
app=app.replace(/try \{ if \(sessionStorage.getItem\('faithful-preview-hidden'\)\)[^\n]*\n[^\n]*previewClose[^\n]*\n/,'');
change("window.addEventListener('hashchange', render);","// Document navigation handles permanent URLs; native section hashes need no rerender.");
change("$('#toTop').onclick = () => { window.scrollTo({top:0, behavior:'smooth'});","$('#toTop').onclick = () => { window.scrollTo({top:0, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});");
change("const menu = $('#indexMenu'), menuBtn = $('#menuBtn');","const menu = $('#indexMenu'), menuBtn = $('#menuBtn');\nmenu.inert=true;\nconst setBackgroundInert = state => ['#siteHeader','#main','#footer','.skip'].forEach(sel=>{const el=$(sel);if(el)el.inert=state;});");
change("function openMenu() { menu.classList.add('open');","function openMenu() { menu.inert=false;setBackgroundInert(true);menu.classList.add('open');");
change("if (restore) menuBtn.focus(); }","menu.inert=true;setBackgroundInert(false);if (restore) menuBtn.focus(); }");
change("setTimeout(() => $('#menuClose').focus(), 60)","$('#menuClose').focus()");
change(" · <a href=\"/contact/\">Contact &amp; CV requests</a>"," · <a href=\"/contact/\">Contact &amp; CV requests</a> · <a href=\"/privacy/\">Privacy</a>");
const support=read('production-support.js');
const appURL=assetFileFromBytes('site.js',support+'\n'+app);
const makeDummy=()=>{const elements=new Map();const dummy=id=>{if(!elements.has(id))elements.set(id,{value:'',innerHTML:'',textContent:'',hidden:false,querySelector:dummy,querySelectorAll:()=>[],classList:{add(){},remove(){},toggle(){}},addEventListener(){}});return elements.get(id);};return {elements,dummy};};
const {dummy}=makeDummy();
const context=vm.createContext({console,Intl,Date,document:{querySelector:dummy,querySelectorAll:()=>[]}});
const run=x=>vm.runInContext(x,context);
run(dataCode+'\nconst land='+json(land)+';const citationData='+json(citation)+';\n'+support+'\n'+app.slice(0,app.indexOf('/* ---- init ----')));
const approved=run('articleList.filter(a=>!a.planned&&!a.external&&!a.originalPublicationDate).map(a=>a.id)');
if(publish) for(const id of approved)assert(config.approvedArticles.includes(id),'Unapproved article: '+id);
const pages=JSON.parse(run(`JSON.stringify({home:home(),about:about(),experience:experiencePage(),projects:projectPage(),research:researchPage(),teaching:teaching(),credentials:credentials(),awards:awardsPage(),service:service(),speaking:speaking(),impact:impact(),blog:blog(),contact:contact(),news:newsPage(),privacy:privacyPage(),...Object.fromEntries(projects.map(p=>['project/'+p.id,projectDetail(p)])),...Object.fromEntries(articleList.map(a=>['article/'+a.id,articlePage(a)]))})`));
assert.equal(Object.keys(pages).length,35,'Unexpected changes to the route inventory');
for(const [route,result,count] of [['projects','projectResults','projectCount'],['research','pubResults','pubCount'],['blog','articleResults','articleCount']]){
 run('bindFilters('+json(route)+')');
 pages[route]=pages[route].replace(new RegExp('(<[^>]+id="'+result+'"[^>]*>)</'),(_,tag)=>tag+dummy('#'+result).innerHTML+'</').replace(new RegExp('(<[^>]+id="'+count+'"[^>]*>)</'),(_,tag)=>tag+dummy('#'+count).textContent+'</');
}
run('bindCitingPapers()');
for(const [id,field] of [['citingResults','innerHTML'],['citingCount','textContent']])pages.impact=pages.impact.replace(new RegExp('(<[^>]+id="'+id+'"[^>]*>)</'),(_,tag)=>tag+dummy('#'+id)[field]+'</');
pages['contact/cv']=run('contact(true)');
pages['not-found']=run("head('Page not found','The page you were looking for has moved or no longer exists.') + section('', arrowLink('Return home','home'))");
const navStart=app.indexOf("$('#nav').innerHTML ="),navEnd=app.indexOf("const menu = $('#indexMenu')");
assert(navStart>0&&navEnd>navStart);run(app.slice(navStart,navEnd));
const nav=dummy('#nav').innerHTML, footer=dummy('#footer').innerHTML,index=dummy('#indexMenu').innerHTML;
const routeHref=run('routeHref');
const profile=JSON.parse(run('JSON.stringify(profile)'));
const authors=run('JSON.stringify(pubs)');
const articleMetadata=JSON.parse(run('JSON.stringify(articleList.map(({id,title,description,date,originalPublicationDate})=>({id,title,description,date,originalPublicationDate})))'));
const projectMetadata=JSON.parse(run('JSON.stringify(projects.map(({id,title,summary})=>({id,title,summary})))'));
const plain = s=>s.replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' ').trim();
const csp = "default-src 'none'; base-uri 'none'; object-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; frame-src https://www.youtube-nocookie.com; connect-src "+(endpoint?'https://formspree.io':"'none'")+"; form-action 'none'; upgrade-insecure-requests";
const themeInit=read('template.html').match(/<script id="theme-init">([\s\S]*?)<\/script>/)[1];
const themeURL=assetFileFromBytes('theme.js',themeInit);
function script(url){const local=path.join(out,url.slice(1));return `<script defer src="${url}" integrity="${sri(fs.readFileSync(local))}"></script>`;}
const themeScript=`<script src="${themeURL}" integrity="${sri(themeInit)}"></script>`;
const template=read('template.html');
const staticTemplate=template.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/,'<meta http-equiv="Content-Security-Policy" content="'+csp+'">')
 .replace(/<meta name="description"[^>]*>\n<meta name="robots"[^>]*>/,'__META__')
 .replace(/<meta property="og:type"[\s\S]*?<meta name="twitter:card"[^>]*>\n/,'')
 .replace(/<link rel="icon"[^>]*>/,'<link rel="icon" type="image/svg+xml" href="/favicon.svg">')
 .replace(/<title>[^<]*<\/title>/,'<title>__TITLE__</title>')
 .replace(/<script id="theme-init">[\s\S]*?<\/script>/,themeScript)
 .replace(/<style>[\s\S]*?<\/style>/,`<link rel="stylesheet" href="${cssURL}" integrity="${sri(css)}">\n<link rel="preload" href="${fonts[0].url}" as="font" type="font/woff" crossorigin>\n<link rel="preload" href="${fonts[3].url}" as="font" type="font/woff" crossorigin>`)
 .replace(/<div class="preview-note"[\s\S]*?<\/div>/,'')
 .replaceAll('href="#home"','href="/"').replaceAll('href="#contact"','href="/contact/"')
 .replace('id="nav" aria-label="Main navigation"></nav>','id="nav" aria-label="Main navigation">__NAV__</nav>')
 .replace('aria-hidden="true"></div>\n<div class="progress"','aria-hidden="true" inert>__INDEX__</div>\n<div class="progress"')
 .replace(/<noscript>[\s\S]*?<\/noscript>/,'__BODY__')
 .replace('id="footer"></footer>','id="footer">__FOOTER__</footer>')
 .replace(/<script>const portrait=[\s\S]*?<\/script>/,'__SCRIPTS__');
const sitemap=[];
const pubList=JSON.parse(authors);
function schemaFor(route,title,desc,canonical) {
 const person={'@type':'Person','@id':origin+'/#person',name:label.replace('Dr ',''),honorificPrefix:'Dr',url:origin+'/',image:origin+portrait,jobTitle:'Machine Learning Research Engineer',sameAs:profile.links.filter(x=>x[0]!=='Email').map(x=>x[1]),alumniOf:[{'@type':'CollegeOrUniversity',name:'University College Dublin'},{'@type':'CollegeOrUniversity',name:'University of Stirling'}],knowsAbout:['Machine learning','Cybersecurity','Agentic AI security','Financial technology']};
 const web={'@type':route==='home'||route==='about'?'ProfilePage':'WebPage',name:title,description:desc,url:canonical,mainEntity:route==='home'||route==='about'?{'@id':person['@id']}:undefined,about:{'@id':person['@id']}};
 const graph=[person,web];
 if(route==='research')graph.push({'@type':'ItemList',itemListElement:pubList.filter(p=>p[5]&&['Journal article','Conference'].includes(p[1])&&!p[4].includes('Accepted')).map((p,i)=>({'@type':'ListItem',position:i+1,item:{'@type':'ScholarlyArticle',name:p[2],url:p[5]}}))});
 if(route.startsWith('article/')){const item=articleMetadata.find(x=>'article/'+x.id===route);if(item && (item.originalPublicationDate||config.approvedArticles.includes(item.id)))graph.push({'@type':'BlogPosting',headline:item.title,description:item.description,author:{'@id':person['@id']},mainEntityOfPage:canonical,image:origin+share,url:canonical,...(item.originalPublicationDate?{datePublished:item.originalPublicationDate}:config.publishedDate?{datePublished:config.publishedDate}:{})});}
 return json({'@context':'https://schema.org','@graph':graph});
}
for(const [route,body] of Object.entries(pages)){
 const page=routeHref(route), canonical=origin+(route==='contact/cv'?'/contact/':route==='not-found'?'/404.html':page);
 const isDraft=route.startsWith('article/')&&!config.approvedArticles.includes(route.slice(8));
 const robots=indexable&&!['contact/cv','not-found'].includes(route)&&!isDraft?'index,follow,max-image-preview:large':'noindex,follow';
 const heading=plain(body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1]||'Page not found');
 const title=route==='home'?label:heading+' | Faithful Onwuegbuche';
 const desc=(route==='home'?defaultDesc:plain(body.match(/<p class="lede">([\s\S]*?)<\/p>/)?.[1]||projectMetadata.find(x=>'project/'+x.id===route)?.summary||articleMetadata.find(x=>'article/'+x.id===route)?.description||heading+' — '+defaultDesc)).slice(0,300);
 const metadata=`<meta name="description" content="${enc(desc)}"><meta name="robots" content="${robots}"><link rel="canonical" href="${enc(canonical)}"><meta property="og:site_name" content="${label}"><meta property="og:type" content="${route.startsWith('article/')?'article':'website'}"><meta property="og:locale" content="en_GB"><meta property="og:title" content="${enc(title)}"><meta property="og:description" content="${enc(desc)}"><meta property="og:url" content="${enc(canonical)}"><meta property="og:image" content="${origin+share}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Professional portrait and website information for Faithful Onwuegbuche"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${enc(title)}"><meta name="twitter:description" content="${enc(desc)}"><meta name="twitter:image" content="${origin+share}"><link rel="sitemap" type="application/xml" href="/sitemap.xml">${config.searchConsoleVerification&&publish?'<meta name="google-site-verification" content="'+enc(config.searchConsoleVerification)+'">':''}<script type="application/ld+json">${schemaFor(route,title,desc,canonical)}</script>`;
 const active=route.startsWith('project/')?'projects':route.startsWith('article/')?'blog':route.split('/')[0];
 const markNav=s=>s.replace(new RegExp('href="'+routeHref(active).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'"(?=[ >])','g'),m=>m+' aria-current="page"');
 const scripts=[dataURL,geoURL[route],appURL].filter(Boolean).map(script).join('\n');
 const file=route==='not-found'?'404.html':page.slice(1)+'index.html';
 const content=staticTemplate.replace('<html lang="en-GB" data-theme="light">',`<html lang="en-GB" data-theme="light" data-route="${route}">`)
 .replace('<body>',`<body class="${route==='home'?'is-home':route.startsWith('contact')?'is-contact':''}">`)
 .replace('__META__',()=>metadata).replace('__TITLE__',()=>enc(title)).replace('__NAV__',()=>markNav(nav)).replace('__BODY__',()=>body).replace('__INDEX__',()=>markNav(index)).replace('__FOOTER__',()=>footer).replace('__SCRIPTS__',()=>scripts);
 assert(!/__([A-Z_]+)__/.test(content),'Unresolved template marker '+route);
 assert.equal((content.match(/<h1[ >]/g)||[]).length,1,route);
 assert(!/href="#(?!main")/.test(content),route+' has hash navigation');
 write(file,content);
 if(!['contact/cv','not-found'].includes(route)&&(!isDraft||!indexable))sitemap.push(canonical);
}
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+sitemap.map(u=>'<url><loc>'+enc(u)+'</loc></url>').join('\n')+'\n</urlset>\n');
write('robots.txt',indexable?'User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n':'User-agent: *\nDisallow: /\n');
write('CNAME','faithfulo.com\n');write('.nojekyll','');
console.log('Built '+Object.keys(pages).length+' rendered pages (35 content pages + CV variant + 404), '+sitemap.length+' sitemap URLs. Mode: '+(publish?'PUBLICATION':verify?'SEO verification':'PRIVATE REVIEW'));

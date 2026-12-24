// Offline structural and functional smoke tests for the generated preview (Node.js).
// Rendered browser/device testing is a separate step, not implied by these checks.
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const file=process.argv[2];if(!file)throw Error('Usage: node test_preview.js <built-html>');
const html=fs.readFileSync(file,'utf8');const js=html.match(/<script>([\s\S]*)<\/script>/)[1];const start=js.indexOf("/* ---- init ----");assert(start>0);
const elements=new Map();const dummy=(id)=>{if(!elements.has(id))elements.set(id,{value:'',innerHTML:'',textContent:'',hidden:false,events:{},querySelector:dummy,querySelectorAll:()=>[],classList:{add(){},remove(){},toggle(){}},addEventListener(e,fn){this.events[e]=fn;}});return elements.get(id);};
const context=vm.createContext({console,Intl,Date,navigator:{},FormData:function(target){return Object.entries(target.fields||{});},document:{querySelector:dummy,querySelectorAll:()=>[]}});vm.runInContext(js.slice(0,start),context);const run=code=>vm.runInContext(code,context);
const pages=JSON.parse(run(`JSON.stringify({home:home(),about:about(),experience:experiencePage(),projects:projectPage(),research:researchPage(),teaching:teaching(),credentials:credentials(),awards:awardsPage(),service:service(),speaking:speaking(),impact:impact(),blog:blog(),contact:contact(),news:newsPage(),privacy:privacyPage(),...Object.fromEntries(projects.map(p=>['project/'+p.id,projectDetail(p)])),...Object.fromEntries(articleList.map(a=>['article/'+a.id,articlePage(a)]))})`));
assert.equal(Object.keys(pages).length,35); // 15 general routes, 13 projects, 7 articles
const valid=new Set([...Object.keys(pages),'contact/cv','research/publications','teaching/supervision','news/phd-graduation','experience/workday','experience/ml-labs','experience/mastercard','experience/nci']);
// Desktop navigation stays focused; the complete index retains all destinations.
assert.deepEqual(JSON.parse(run('JSON.stringify(navPages)')),[['experience','Experience'],['projects','Projects'],['research','Research'],['teaching','Teaching'],['credentials','Skills'],['speaking','Speaking']]);
const indexLinks=JSON.parse(run('JSON.stringify(groups.flatMap(g=>g.pages.map(p=>p[0])))'));
assert.equal(new Set(indexLinks).size,13);
for(const [route] of JSON.parse(run('JSON.stringify(navPages)')))assert(indexLinks.includes(route));
for(const route of ['impact','blog','speaking','about','awards','service','news','contact'])assert(indexLinks.includes(route));
for(const [route,body] of Object.entries(pages)){
 assert(body.includes('<h1>'),route+' has no h1');assert(!body.includes('>undefined<')&&!body.includes('>null<'),route+' has unresolved values');
 for(const a of body.matchAll(/href="#([^" ]+)"/g))assert(valid.has(a[1]),route+' broken route: '+a[1]);
}
for(const p of ['fortress','mlran','bitcoin','attaxml']){let b=pages['project/'+p];for(const text of ['The problem','My contribution','Engineering approach','Outcomes &amp; impact','Context and limitations'])assert(b.includes(text),p+' missing '+text);}
assert(pages.home.includes('Professional experience')&&pages.home.includes('Get in touch')&&pages.home.includes('Speaking &amp; media'));
assert(pages.impact.includes(String(run('publicEngagement.github.stars')))&&pages.impact.includes('Repository stars'));if(run('publicEngagement.zenodo.downloads===null'))assert(pages.impact.includes('not currently available'));else assert(pages.impact.includes('Downloads'));
assert(pages.contact.includes('Request a CV')&&pages.contact.includes('not stored or transmitted'));assert.equal((pages.contact.match(/<form /g)||[]).length,1);assert(run('contact(true)').includes('value="cv" selected'));
assert(!/href="[^\"]*\.pdf"[^>]*>[^<]*CV/i.test(pages.contact),'CV download unexpectedly exposed');
run("bindFilters('projects')");assert.equal(dummy('#projectCount').textContent,'13 projects');
const allProjectCards=dummy('#projectResults').innerHTML;
assert.equal((allProjectCards.match(/<article class="project-card[ "]/g)||[]).length,13,'All catalogue cards must have the same card layout');
assert.equal((allProjectCards.match(/<figure class="project-media /g)||[]).length,13,'All catalogue cards must have thumbnails');
assert.equal(new Set([...allProjectCards.matchAll(/<img src="([^"]+)" alt="([^"]+)"/g)].map(x=>x[1])).size,13,'Catalogue thumbnails must be distinct');
assert.equal((pages.home.match(/<figure class="project-media /g)||[]).length,4,'Homepage must retain four featured thumbnails');
for(const [route,body] of Object.entries(pages))assert.equal((body.match(/<h1[ >]/g)||[]).length,1,route+' must have exactly one h1');
assert(run('projects.every(p=>catalogueImages[p.id]&&assets[catalogueImages[p.id][0]])'));
dummy('#projectSearch').value='bitcoin';dummy('#projectSearch').events.input();assert.equal(dummy('#projectCount').textContent,'1 project');dummy('#projectSearch').value='not-a-real-project';dummy('#projectSearch').events.input();assert(dummy('#projectResults').innerHTML.includes('No matching projects.'));
run("bindFilters('research')");assert.equal(dummy('#pubCount').textContent,'20 publications');dummy('#pubYear').value='2026';dummy('#pubYear').events.change();assert(dummy('#pubCount').textContent.startsWith('6 '));
run("bindFilters('blog')");assert.equal(dummy('#articleCount').textContent,'7 articles');dummy('#articleSearch').value='mathematics';dummy('#articleSearch').events.input();assert(dummy('#articleResults').innerHTML.includes('My Favourite Mathematics Quotes'));
run('bindCitingPapers()');const citingTotal=run('citationData.citingCount');assert.equal(dummy('#citingCount').textContent,'Showing '+Math.min(10,citingTotal)+' of '+citingTotal+' citing publications');dummy('#citingMore').onclick();assert(dummy('#citingCount').textContent.startsWith('Showing '+Math.min(20,citingTotal)));dummy('#citingSearch').value='not-a-real-paper';dummy('#citingSearch').oninput();assert(dummy('#citingResults').innerHTML.includes('No matching publications.'));
assert(run('citationData.papers.length===citationData.citingCount&&citationData.locations.length<=citationData.institutionCount'));
assert(html.includes('noindex,nofollow,noarchive'));
run('bindForms(false)');const cv=dummy('#contactForm'),cvOut=dummy('#contactResult');dummy('#enquiryType').value='cv';dummy('#enquiryType').events.change();cv.events.submit({preventDefault(){},target:{fields:{type:'cv',name:'Example Person',organisation:'Test Organisation',email:'test@example.com',cvtype:'Industry CV',reason:'Discuss a research opportunity'}}});assert(cvOut.innerHTML.includes('mailto:faithful.onwuegbuche@gmail.com?subject='));assert(cvOut.innerHTML.includes('Nothing has been sent'));assert(cvOut.innerHTML.includes('Copy email'));assert(cvOut.innerHTML.includes('Discuss a research opportunity'));cv.events.input();assert.equal(cvOut.innerHTML,'');cv.events.submit({preventDefault(){},target:{fields:{type:'cv',name:'test',organisation:'test',email:'test@example.com',cvtype:'Industry CV',reason:' '}}});assert(cvOut.innerHTML.includes('complete all required fields'));
assert(pages.home.indexOf('Professional experience') < pages.home.indexOf('Selected projects'));
for(const target of ['experience','awards','research/publications','teaching/supervision','project/bitcoin'])assert(pages.home.includes('class="stat stat-link" href="#'+target+'"'));
assert.equal((pages.home.match(/class="stat stat-link"/g)||[]).length,5);
assert(pages.home.includes('€275k<em>+</em>')&&pages.home.includes('13<em>+</em>')&&pages.home.includes('Peer-reviewed papers published'));
// V6: the complete profile is part of the hero, after the research statement.
const heroBlock=pages.home.split('<section class="hero band">')[1].split('</section>')[0];
assert(heroBlock.includes('class="hero-profile rise"'));
for(const intro of ['intro2','intro3','intro4'])assert(heroBlock.includes(run(intro)));
assert(heroBlock.indexOf('class="hero-statement')<heroBlock.indexOf('class="hero-profile'));
assert(heroBlock.indexOf('class="hero-profile')<heroBlock.indexOf('class="hero-actions'));
assert(!pages.home.includes('class="wrap intro-grid"'));
assert(pages.home.indexOf('class="hero-stats"')<pages.home.indexOf('Professional experience'));
assert(pages.home.includes('Using AI to secure digital systems and investigating how AI itself can be secured.'));
assert(html.includes('<span class="name">Faithful Chiagoziem Onwuegbuche</span>'));
assert(run('assets["logo-ml-labs"].url==="User-supplied institutional logo"'));
const roleBlock=pages.home.split('<div class="roles">')[1].split('</section>')[0];
assert.deepEqual([...roleBlock.matchAll(/<h3>([^<]+)<\/h3>/g)].map(x=>x[1]),['Workday','ML-Labs','Mastercard Foundry','National College of Ireland']);
assert.equal((pages.home.match(/class="pubitem reveal"/g)||[]).length,2);
assert.equal((pages.home.match(/class="project-card flagship reveal"/g)||[]).length,4);
assert(pages.home.includes('home-project-grid'));
assert(pages.awards.includes('€275k<em>+</em>')&&pages.awards.includes('Collaborative funding')&&pages.awards.includes('team award'));
assert(pages.home.includes('150+')&&pages.home.includes('h-index 7'));assert(pages.impact.includes('151')&&pages.impact.includes('Google Scholar h-index')&&pages.impact.includes('Google Scholar i10-index'));
assert(pages.impact.includes('separate')&&pages.impact.includes('OpenAlex'));
assert(pages.teaching.includes('id="research-supervision"'));
assert(pages['project/fortress'].includes('Illustrative, not a production architecture'));
assert(pages['article/guide'].includes('data-scroll-to="article-section-2"'));
assert(pages['article/guide'].includes('Conceptual illustration')&&pages['article/guide'].includes('min read'));
assert(pages.home.includes('aria-label="LinkedIn"')&&pages.home.includes('aria-label="Google Scholar"'));
assert(run('assets["logo-nci"].url==="User-supplied institutional logo"&&assets["logo-ucd"].url==="User-supplied institutional logo"'));
dummy('#enquiryType').value='general';dummy('#enquiryType').events.change();cv.events.submit({preventDefault(){},target:{fields:{type:'general',name:'Example',email:'example@example.com',subject:'Research',message:'Test message'}}});assert(cvOut.innerHTML.includes('Test message')&&cvOut.innerHTML.includes('Nothing has been sent'));
cv.events.submit({preventDefault(){},target:{fields:{type:'general',name:'Example',email:'invalid-address',subject:'Research',message:'Test message'}}});assert(cvOut.innerHTML.includes('valid email address'));
if(process.env.PREVIEW_TEST_OUTPUT)fs.writeFileSync(process.env.PREVIEW_TEST_OUTPUT,JSON.stringify(pages));
console.log('PASS: 35 routes, internal links, flagship case studies, project/publication/blog filters, citation pagination, single form email draft validation, Scholar figures, previous design decisions and private preview requirements.');

assert.equal((pages.home.match(/class="newsitem reveal"/g)||[]).length,6);
assert.equal((pages.home.match(/class="gallery-card"/g)||[]).length,4);
assert(pages.home.indexOf('News &amp; blog')<pages.home.indexOf('class="gallery-carousel reveal"'));
for (const id of ['workday','ml-labs','mastercard','nci']) {
 assert(pages.home.includes('href="#experience/'+id+'"'));
 assert(pages.experience.includes('id="experience-'+id+'"'));
}
assert(pages.news.includes('id="news-phd-graduation"'));
assert(pages.experience.includes('Entrepreneurship and Research Commercialisation'));
assert(pages.experience.includes('href="https://www.workday.com/" target="_blank" rel="noopener noreferrer"'));
assert(pages.contact.includes('Speaking Engagement')&&pages.contact.includes('Interviews and podcasts'));
assert(!/class="(?:tile-num|work-index|num)"/.test(Object.values(pages).join('')));
assert.equal(run('safeHref("javascript:alert(1)")'),'#home');
assert.equal(run('safeHref("data:text/html,hello")'),'#home');
assert.equal(run('safeHref("https://example.com/?a=1&b=2")'),'https://example.com/?a=1&amp;b=2');
assert(html.includes("script-src 'sha256-")&&!html.includes("script-src 'unsafe-inline'"));
cv.events.submit({preventDefault(){},target:{fields:{type:'speaking',name:'Example',email:'example@example.com',subject:'Podcast',message:'<img src=x onerror=alert(1)>'}}});
assert(cvOut.innerHTML.includes('Speaking engagement')&&cvOut.innerHTML.includes('&lt;img'));
assert(!cvOut.innerHTML.includes('<img src=x'));
console.log('Additional gallery, navigation, contact and security checks passed.');

// Carousel sequence and wrap-around: next photo is right of centre and enters
// from that side on each right-to-left automatic step.
assert.equal(run('GALLERY_INTERVAL'), 5000);
for (let active=0; active<4; active++) {
 assert.equal(run(`galleryPosition(${active},${active},4)`),'centre');
 assert.equal(run(`galleryPosition(${(active+1)%4},${active},4)`),'right');
 assert.equal(run(`galleryPosition(${(active+3)%4},${active},4)`),'left');
}
assert.equal(run('galleryIndex(-1,4)'),3);
assert.equal(run('galleryIndex(4,4)'),0);
assert.equal((pages.home.match(/class="gallery-dot"/g)||[]).length,4);
assert(pages.home.includes('aria-label="Pause automatic slideshow"'));
assert(pages.home.includes('aria-label="Photograph preview"'));
console.log('PASS: carousel interval, right-to-left ordering, cyclic slots, dots and pause control.');

// Editorial approval does not enable the live service in a private review.
assert.equal(run('approvedArticles.length'),7);
assert(articleStatesAreApproved());
function articleStatesAreApproved() {
  return !Object.entries(pages).filter(([route])=>route.startsWith('article/')).some(([,body])=>body.includes('Draft for review')) && !pages.blog.includes('Draft for review');
}
assert.equal(run('formEndpoint'),'');
assert(!html.includes('https://formspree.io/f/'));
console.log('PASS: seven approved articles; private form submission is disabled.');

/* ==========================================================================
   Faithful Onwuegbuche — site application
   Renders every route from the data files. Pure render functions sit above the
   "init" marker (they are exercised by test_preview.js without a DOM); DOM
   wiring, interaction and animation sit below it.
   ========================================================================== */

// ---------- Utilities ----------
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ARW = '<span class="arw" aria-hidden="true">→</span>';
const EXT = '<span class="arw" aria-hidden="true">↗</span>';
// Only public web, mail and internal hash destinations are allowed. Reject script/data URLs.
const safeHref = u => /^(?:https?:\/\/[^\s]+|mailto:[^\s]+|#[a-z0-9/-]+)$/i.test(String(u ?? '')) ? esc(u) : '#home';
const blank = u => /^https?:\/\//i.test(String(u)) ? ' target="_blank" rel="noopener noreferrer"' : '';
const ext = (t, u) => u.startsWith('#') ? `<a href="${safeHref(u)}">${esc(t)}</a>` : `<a href="${safeHref(u)}"${blank(u)}>${esc(t)}</a>`;
const link = (t, h, cls = '') => `<a href="${safeHref('#'+h)}"${cls ? ` class="${cls}"` : ''}>${esc(t)}</a>`;
const arrowLink = (t, h) => `<a class="arrow-link" href="${safeHref('#'+h)}">${esc(t)} ${ARW}</a>`;
const arrowExt = (t, u) => `<a class="arrow-link ext" href="${safeHref(u)}"${blank(u)}>${esc(t)} ${u.startsWith('http') ? EXT : ARW}</a>`;
const btn = (t, h, primary = false) => `<a class="btn${primary ? ' primary' : ''}" href="${safeHref('#'+h)}">${esc(t)}${primary ? ' ' + ARW : ''}</a>`;
const socialIcons={
 'Email':'<path d="M2 5h20v14H2z" rx="2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m2 6 10 8L22 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
 'LinkedIn':'<path d="M20.5 2h-17A1.5 1.5 0 0 0 2 3.5v17A1.5 1.5 0 0 0 3.5 22h17a1.5 1.5 0 0 0 1.5-1.5v-17A1.5 1.5 0 0 0 20.5 2ZM8 19H5V9h3ZM6.5 7.7a1.7 1.7 0 1 1 0-3.4 1.7 1.7 0 0 1 0 3.4ZM19 19h-3v-5.3c0-1.4-.5-2.1-1.6-2.1-1.2 0-1.9.9-1.9 2.1V19h-3V9h2.9v1.4a3.5 3.5 0 0 1 3-1.6c2.4 0 3.6 1.5 3.6 4.2Z" fill="currentColor" fill-rule="evenodd"/>',
 'GitHub':'<path fill="currentColor" d="M12 .75a11.25 11.25 0 0 0-3.56 21.92c.56.1.77-.24.77-.54v-2.1c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 1.72 2.63 1.22 3.27.93.1-.73.39-1.23.71-1.51-2.5-.28-5.12-1.25-5.12-5.56 0-1.23.44-2.23 1.16-3.02-.12-.28-.5-1.43.11-2.98 0 0 .95-.3 3.09 1.15a10.77 10.77 0 0 1 5.63 0c2.14-1.45 3.09-1.15 3.09-1.15.61 1.55.23 2.7.11 2.98.72.79 1.15 1.79 1.15 3.02 0 4.32-2.63 5.27-5.14 5.55.4.35.76 1.04.76 2.09v3.11c0 .3.2.65.78.54A11.25 11.25 0 0 0 12 .75Z"/>',
 'Google Scholar':'<path fill="currentColor" d="M12 1 0 10l4.7 3.4a7.8 7.8 0 0 1 14.6 0L24 10z"/><path fill="currentColor" d="M12 9a7 7 0 1 0 0 14 7 7 0 0 0 0-14z"/><path d="M20 11v6" stroke="currentColor" stroke-width="1.4"/>',
 'ORCID':'<circle cx="12" cy="12" r="11" fill="currentColor"/><circle cx="7.5" cy="7" r="1.15" class="icon-cutout"/><path class="icon-cutout" d="M6.6 9.4h1.8v8.4H6.6zM10.5 6.9h3.8c4.1 0 6 2.5 6 5.5s-1.9 5.5-6 5.5h-3.8zm1.8 1.7v7.6H14c3 0 4.4-1.4 4.4-3.8S17 8.6 14 8.6z" fill-rule="evenodd"/>',
 'X':'<path d="M3 2h4.8l5.5 7.4L19.6 2H22l-7.5 9.1L23 22h-4.9l-6-8.1L5.5 22H3l8-9.8L3 2Zm3.1 1.7 12.9 16.6h1.9L8 3.7Z" fill="currentColor" fill-rule="evenodd"/>'
};
const profileLinks = a => `<div class="profile-links social-links" aria-label="Professional profiles">${a.map(([t,u]) => socialIcons[t] ? `<a class="social-link" href="${safeHref(u)}" title="${esc(t)}" aria-label="${esc(t)}"${blank(u)}><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${socialIcons[t]}</svg></a>` : ext(t,u)).join('')}</div>`;
// Use verified build-time image dimensions to reserve layout space; offline
// source images may omit them. Owner-provided media is bundled locally.
const imageSize = a => Number.isInteger(a?.width) && a.width > 0 && Number.isInteger(a?.height) && a.height > 0 ? ` width="${a.width}" height="${a.height}"` : '';
const localOwnerMedia = a => a?.localSource === true;
const localMediaHref = a => /^\/assets\/portfolio\/[A-Za-z0-9.-]+$/.test(a?.src || '') ? esc(a.src) : '';
const mediaHref = a => (localOwnerMedia(a) || /^https:\/\/i\.ytimg\.com\/vi\//i.test(a?.url || '')) ? localMediaHref(a) : /^https:\/\//i.test(a?.url || '') ? safeHref(a.url) : '';
const sourceCaption = a => { const href = mediaHref(a); return href ? ' · <a href="'+href+'" target="_blank" rel="noopener noreferrer">'+(localOwnerMedia(a)?'View image':'Source')+'</a>' : ''; };
const list = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
const pad = n => String(n).padStart(2, '0');
const eyebrow = text => `<p class="eyebrow"><span class="rule"></span>${esc(text)}</p>`;
const icons = {
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1Z"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>'
};

// ---------- Core copy ----------
const scholarMetrics = {citations:151,hIndex:7,i10Index:6}; // Author-confirmed, 19 Dec 2026.
const intro1 = 'I am a Machine Learning Research Engineer and Lecturer with over six years of experience applying machine learning to challenges in cybersecurity and FinTech. I currently lead the development of FORTRESS at Workday, focusing on the security and resilience of enterprise AI agents, and teach at the National College of Ireland.';
const intro2 = 'My research focuses on developing artificial intelligence systems to secure critical infrastructure, combat cybercrime and advance financial inclusion, as well as addressing the security risks associated with AI systems themselves.';
const intro3 = 'I hold a PhD in Machine Learning and Cybersecurity from University College Dublin, master’s degrees in Financial Technology and Financial Mathematics, and a first-class degree in Mathematics and Statistics.';
const intro4 = 'I am interested in connecting academic research to practice, building useful tools and mentoring the next generation of researchers and engineers. My work brings together mathematical modelling, machine learning, cybersecurity and financial technology.';

// ---------- Information architecture ----------
// Every original route is preserved. Pages are grouped so the 13 destinations
// read as three clear sections rather than one long navigation bar.
const navPages = [['experience','Experience'],['projects','Projects'],['research','Research'],['teaching','Teaching'],['credentials','Skills'],['speaking','Speaking']];
const groups = [
  {id:'work', label:'Work', pages:[['projects','Projects'],['research','Research & publications'],['impact','Citations & impact'],['blog','Blog']]},
  {id:'career', label:'Career', pages:[['experience','Experience'],['teaching','Teaching & supervision'],['credentials','Skills & credentials'],['speaking','Speaking & media']]},
  {id:'profile', label:'Profile', pages:[['about','About'],['awards','Awards & funding'],['service','Service & leadership'],['news','News'],['contact','Contact & CV']]}
];
const morePages = [['about','About'],['credentials','Skills & Credentials'],['awards','Awards & Funding'],['service','Service & Leadership'],['speaking','Speaking & Media'],['contact','Contact']];
const allPages = [['home','Home'],['projects','Projects'],['research','Research'],['impact','Impact'],['experience','Experience'],['teaching','Teaching'],['blog','Blog'],...morePages,['news','News']];
const pageTitles = Object.fromEntries(allPages);
const groupOf = route => groups.find(g => g.pages.some(([id]) => id === route));
let pageCleanup = () => {};
let initialRenderDone = false;

// ---------- Page scaffolding ----------
const subnav = route => { const g = groupOf(route); return g ? `<nav class="subnav" aria-label="${esc(g.label)} pages">${g.pages.map(([id, n]) => `<a href="#${id}"${id === route ? ' class="active" aria-current="page"' : ''}>${esc(n)}</a>`).join('')}</nav>` : ''; };
const crumbFor = route => { const g = groupOf(route); return g ? `<span>${esc(g.label)}</span>` : ''; };
// head(title, description, options|backHtml)
const head = (title, desc, opts = {}) => {
  if (typeof opts === 'string') opts = {back: opts};
  const crumb = opts.crumb ?? (opts.route ? crumbFor(opts.route) : '');
  return `<header class="pagehead band${opts.long ? ' long' : ''}"><div class="wrap">${opts.back || ''}${crumb ? `<p class="crumb">${crumb}</p>` : ''}<h1>${esc(title)}</h1>${desc ? `<p class="lede">${esc(desc)}</p>` : ''}${opts.extra || ''}${opts.route ? subnav(opts.route) : ''}</div></header>`;
};
// section(title, content, actionHtml | {eyebrow, num, lede, action, cls})
const section = (title, content, opts = {}) => {
  if (typeof opts === 'string') opts = {action: opts};
  const headHtml = title ? `<div class="section-head reveal"><div class="sh-main">${opts.eyebrow ? eyebrow(opts.eyebrow) : ''}<h2>${esc(title)}</h2>${opts.lede ? `<p class="lede">${opts.lede}</p>` : ''}</div>${opts.action || ''}</div>` : '';
  return `<section class="section${opts.cls ? ' ' + opts.cls : ''}"><div class="wrap">${headHtml}${content}</div></section>`;
};
const backLink = (t, h) => `<a class="back" href="${safeHref('#'+h)}"><span aria-hidden="true">←</span> ${esc(t)}</a>`;

// ---------- Logos & entries ----------
// Logos identify the named institution only, without implying endorsement.
const organisationLogos = [
  [/Workday/i,'workday'],[/ML-Labs/i,'ml-labs'],[/AWARE AI Lab/i,'aware-ai'],[/Rochester Institute of Technology/i,'rit'],[/Mastercard|CipherTrace/i,'mastercard'],[/Brighter Futures Initiative/i,'brighter'],[/National College of Ireland/i,'nci'],[/University College Dublin|UCD School/i,'ucd'],[/University of Stirling/i,'stirling'],[/Pan African University|African Union Commission/i,'pau'],[/Ignatius Ajuru University/i,'iaue'],[/Commonwealth Scholarship/i,'csc-uk'],[/Research Ireland/i,'researchireland'],[/NYSC/i,'nysc'],[/Vanderbilt/i,'vanderbilt'],[/Coursera/i,'coursera'],[/Rutgers/i,'rutgers'],[/Microsoft/i,'microsoft'],[/IBM/i,'ibm'],[/CIFAR/i,'cifar'],[/Vector Institute/i,'vector'],[/Oxford Machine Learning|OxML/i,'oxml'],[/African Institute for Mathematical Sciences/i,'aims'],[/Deep Learning Indaba/i,'deep-learning-indaba'],[/CIMPA/i,'cimpa'],[/Electrical and Electronics Engineers|IEEE/i,'ieee'],[/Irish Computer Society/i,'ics'],[/Association for Computing Machinery|\bACM\b/i,'acm'],[/Blockchain Ireland/i,'blockchainireland']
];
const firstLogo = (title, org) => { const text = org + ' ' + title; return organisationLogos.find(([pattern, id]) => pattern.test(text) && assets['logo-' + id])?.[1]; };
const logoImage = (title, org) => { const id = firstLogo(title, org); return id ? `<span class="org-logo" data-logo="${esc(id)}"><img src="${assets['logo-' + id].src}"${imageSize(assets['logo-' + id])} alt="" loading="lazy" decoding="async"></span>` : ''; };
const entry = (date, title, org, body = '', media = null, detail = {}) => {
  const visual = media === null ? logoImage(title, org) : media;
  return `<article class="entry reveal"${detail.id ? ` id="experience-${esc(detail.id)}" tabindex="-1"` : ''}><time>${esc(date)}</time><div class="entry-main${visual ? ' with-media' : ''}"><div class="entry-copy"><h3>${esc(title)}</h3>${org ? `<p class="org">${detail.url ? ext(org, detail.url) + EXT : esc(org)}</p>` : ''}${body}</div>${visual}</div></article>`;
};
const timeline = items => `<div class="timeline">${items.join('')}</div>`;
const metric = (value, label) => `<div class="metric"><strong>${esc(value)}</strong><span>${esc(label)}</span></div>`;

// ---------- Project imagery ----------
const featuredImages = {
  fortress:['project-fortress-concept','Conceptual FORTRESS workflow linking agentic systems and trust boundaries to threat modelling, adversarial testing and security assurance','FORTRESS · conceptual workflow','diagram'],
  mlran:['project-mlran','Ransomware detection pipeline from the MLRan paper','Published MLRan pipeline','diagram'],
  bitcoin:['project-bitcoin','Faithful at Mastercard Foundry','At Mastercard Foundry','photo bitcoin-photo'],
  attaxml:['project-attaxml','ATTAXML extreme multi-label learning evaluation chart','ATTAXML evaluation results','diagram']
};
// Original diagrams are labelled as conceptual, not experimental results.
const catalogueImages = {...featuredImages,
  guide:['catalogue-guide','The five GUIDE-MLRan principles: diversity, sample quality, sandbox, feature extraction and reproducibility','GUIDE-MLRan principles · schematic','diagram'],
  mitre:['catalogue-mitre','Conceptual mapping of behavioural features to multiple MITRE ATT&CK techniques','Behavioural annotation · schematic','diagram'],
  image:['catalogue-image','Illustrative representation of behavioural features transformed into an image matrix','Behaviour-to-image · schematic','diagram'],
  supconran:['catalogue-supconran','Illustrative telemetry and image inputs contributing to a shared embedding with grouped representations','Multimodal learning · schematic','diagram'],
  evolution:['catalogue-evolution','Published MLRan stacked bar chart showing goodware and ransomware sample distribution across years','MLRan paper · sample dates (Fig. 5)','diagram'],
  phishing:['talk-isaca24','Faithful presenting phishing research at the ISACA Ireland Annual Conference 2024','ISACA Ireland · 2024','photo'],
  fairness:['catalogue-fairness','Conceptual comparison of model outcomes between two groups for fairness evaluation','Fairness evaluation · schematic','diagram'],
  sentiment:['catalogue-sentiment','Conceptual financial tweets to support vector machine classifier to sentiment analysis pipeline','Sentiment classification · schematic','diagram'],
  var:['catalogue-var','Illustrative return distribution with a highlighted lower-tail Value-at-Risk threshold','Value-at-Risk · illustrative','diagram']
};
const projectMedia = (p, catalogue = false) => {
  const f = (catalogue ? catalogueImages : featuredImages)[p.id];
  if (!f || !assets[f[0]]) return '';
  // Images link to the project itself; source attribution stays in the caption.
  return `<figure class="project-media ${f[3]}"><a href="#project/${p.id}" aria-label="${esc('View project: '+p.title)}"><img src="${assets[f[0]].src}"${imageSize(assets[f[0]])} alt="${esc(f[1])}" loading="lazy" decoding="async"></a><figcaption>${esc(f[2])}${sourceCaption(assets[f[0]])}</figcaption></figure>`;
};
const proof = (p, n = 2) => { const c = caseStudies[p.id]; return c ? `<div class="proof">${c.evidence.slice(0, n).map(([v, l]) => `<div><strong>${esc(v)}</strong><span>${esc(l)}</span></div>`).join('')}</div>` : ''; };
const card = p => {
  const c = caseStudies[p.id];
  return `<article class="project-card${c ? ' flagship' : ''} reveal">${projectMedia(p, true)}<div class="card-body">${c ? '<span class="flag">Case study</span>' : ''}<div class="meta"><span>${esc(p.category.join(' · '))}</span></div><h3>${link(p.title, 'project/' + p.id)}</h3><p>${esc(p.summary)}</p>${proof(p)}${arrowLink(c ? 'Read the case study' : 'View project', 'project/' + p.id)}</div></article>`;
};
const workRow = (p, i) => {
  const c = caseStudies[p.id];
  return `<article class="work-row reveal"><div class="work-body"><div class="meta"><span>${esc(p.category.join(' · '))}</span>${c ? `<span>${esc(c.organisation)}</span>` : ''}</div><h3>${link(p.title, 'project/' + p.id)}</h3><p class="work-sub">${esc(p.subtitle)}</p><p class="sum">${esc(p.summary)}</p>${proof(p)}${arrowLink(c ? 'Read the case study' : 'View project', 'project/' + p.id)}</div>${projectMedia(p)}</article>`;
};

// ---------- Lists ----------
// News anchors are stable across ordering changes; gallery captions point to the full news archive.
const newsRows = (items, archive = false) => items.map(([date, body, id]) => `<div class="newsitem reveal"${archive && id ? ` id="news-${esc(id)}" tabindex="-1"` : ''}><time>${esc(date)}</time><p>${esc(body)}${!archive && id ? ' '+arrowLink('View update', 'news/'+id) : ''}</p></div>`).join('');
// The next photograph is on the right, so automatic progress moves the roll
// from right to left. Modular positions make the sequence loop indefinitely.
const GALLERY_INTERVAL = 5000;
const galleryIndex = (index, count) => ((index % count) + count) % count;
function galleryPosition(index, active, count, hiddenSide = 'right') {
  const distance = galleryIndex(index - active, count);
  if (distance === 0) return 'centre';
  if (distance === 1) return 'right';
  if (distance === count - 1) return 'left';
  return 'far-' + hiddenSide;
}
function gallerySection() {
  if (!galleryData.length) return '';
  const first = galleryData[0];
  // The matte uses the original image as a soft background; the foreground
  // always preserves the full photograph, including the original watermark.
  const cards = galleryData.map((item, i) => {
    const position = galleryPosition(i, 0, galleryData.length);
    return `<button type="button" class="gallery-card" data-index="${i}" data-position="${position}" aria-label="${esc(position === 'centre' ? 'Enlarge ' + item.title : 'Show ' + item.title)}" tabindex="${i === 0 ? 0 : -1}"${position.startsWith('far-') ? ' aria-hidden="true"' : ''}><img class="gallery-matte" src="${item.src}"${imageSize(item)} alt="" aria-hidden="true" draggable="false"><img class="gallery-photo" src="${item.src}" width="${item.width}" height="${item.height}" alt="${esc(item.alt)}" decoding="async" draggable="false"><span class="gallery-card-title">${esc(item.title)} <span>· December 2026</span></span></button>`;
  }).join('');
  const dots = galleryData.map((item, i) => `<button type="button" class="gallery-dot" data-index="${i}" aria-label="Show photograph ${i+1}: ${esc(item.title)}" aria-pressed="${i === 0}"></button>`).join('');
  const controls = galleryData.length > 1 ? `<div class="gallery-controls"><button type="button" class="gallery-arrow gallery-left" aria-label="Show photograph on the left">←</button><div class="gallery-dots" role="group" aria-label="Choose a photograph">${dots}</div><button type="button" class="gallery-arrow gallery-right" aria-label="Show photograph on the right">→</button><button type="button" class="gallery-pause" aria-label="Pause automatic slideshow">Pause</button></div>` : '';
  return section('Gallery', `<div id="galleryCarousel" class="gallery-carousel reveal" role="region" aria-roledescription="carousel" aria-label="Graduation photographs"><div class="gallery-stage">${cards}</div>${controls}<div class="gallery-caption"><p class="gallery-description">${esc(first.caption)}</p><a class="arrow-link gallery-news" href="${safeHref('#news/'+first.news)}">Graduation news <span aria-hidden="true">↗</span></a></div><span class="sr-only gallery-announcement" aria-live="polite"></span></div><dialog id="galleryDialog" class="gallery-dialog" aria-label="Photograph preview"><form method="dialog"><button class="iconbtn" type="submit" aria-label="Close photograph">${icons.close}</button></form><img alt=""><p></p></dialog>`, {cls:'gallery-section',eyebrow:'In pictures',lede:'Swipe, drag, or select a photograph to explore.'});
}
const publication = (p, i) => `<article class="pubitem reveal"><div class="pub-year">${esc(p[0])}</div><div><div class="meta"><span>${esc(p[1])}</span></div><h3>${p[5] ? ext(p[2], p[5]) : esc(p[2])}</h3><p class="authors">${esc(p[3])}</p><p class="venue">${esc(p[4])}</p><div class="pub-actions">${p[5] ? arrowExt('View publication', p[5]) : ''}<button type="button" class="copybtn" data-pub="${i}">Copy reference</button></div></div></article>`;
const articleStatus = a => a.planned ? '<span class="status">Planned article</span>' : (a.external || a.originalPublicationDate) ? '<span class="status">Existing article</span>' : '<span class="status draft">Draft for review</span>';
const articleArt={
 'guide':['article-guide','Conceptual diagram of the five GUIDE-MLRan principles'],
 'collection':['article-collection','Sample collection, validation, family labels and metadata pipeline'],
 'cuckoo':['article-cuckoo','Sample queue, automated sandbox analysis and reports'],
 'parsers':['article-parsers','JSON reports converted by parsers to a binary feature matrix'],
 'mathematics':['article-mathematics','Mathematical notation and an illustrative function curve'],
 'agent-threats':['article-agent-threats','Conceptual diagram linking instructions and agent authority to tools, memory and other agents'],
 'ransomware-agents':['article-ransomware-agents','AI for security and security for AI, converging on secure digital systems']
};
const readingTime=a=>Math.max(1,Math.ceil((a.body||'').replace(/<[^>]+>/g,' ').replace(/&[^;]+;/g,' ').trim().split(/\s+/).length/220));
const articleImage=a=>{const x=articleArt[a.id];return x&&assets[x[0]]?`<img src="${assets[x[0]].src}"${imageSize(assets[x[0]])} alt="${esc(x[1])}" loading="lazy" decoding="async">`:'';};
const articleContents=a=>{const items=[];const body=a.body.replace(/<h([23])>(.*?)<\/h[23]>/g,(match,level,label)=>{const id='article-section-'+(items.length+1);items.push({id,label:label.replace(/<[^>]+>/g,''),level});return `<h${level} id="${id}" tabindex="-1">${label}</h${level}>`;});return {body,items};};
const articleRow = a => `<article class="article-row illustrated reveal">${a.planned?'':`<a class="article-thumb" href="${a.external?safeHref(a.external):'#article/'+a.id}" aria-label="${esc('Read '+a.title)}"${a.external?blank(a.external):''}>${articleImage(a)}</a>`}<div class="article-copy"><div class="meta"><span>${esc(a.category)}</span>${a.series ? `<span>${esc(a.series)}</span>` : ''}${a.date ? `<span>${esc(a.date)}</span>` : ''}${a.body?`<span>${readingTime(a)} min read</span>`:''}</div><h3>${a.planned ? esc(a.title) : a.external ? ext(a.title,a.external) : link(a.title,'article/'+a.id)}</h3><p>${esc(a.description)}</p><div class="pub-actions">${a.planned?'':a.external?arrowExt('Read original article',a.external):arrowLink('Read article','article/'+a.id)}${articleStatus(a)}</div></div></article>`;
const selectOpts = (opts, all) => `<option value="">${esc(all)}</option>` + opts.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join('');

// ---------- Home ----------
function home() {
  const d = citationData;
  const roles = [['workday','Workday','Agentic AI Security Research Engineer','June 2026 – Present','experience/workday'],['ml-labs','ML-Labs','PhD Researcher in Machine Learning & Cybersecurity','September 2021 – January 2026','experience/ml-labs'],['mastercard','Mastercard Foundry','Machine Learning Research Engineer','May – August 2023','experience/mastercard'],['nci','National College of Ireland','Associate Lecturer','September 2022 – Present','experience/nci']];
  const roleCards = roles.map(([logo, org, title, date, route]) => `<article class="role reveal"><div class="role-logo" data-logo="${esc(logo)}"><img src="${assets['logo-' + logo].src}"${imageSize(assets['logo-' + logo])} alt="" loading="lazy" decoding="async"></div><div class="role-copy"><h3>${esc(org)}</h3><p>${link(title, route)}</p><small>${esc(date)}</small></div></article>`).join('');

  const hero = `<section class="hero band"><div class="wrap hero-grid">
    <div class="hero-main">
      <p class="eyebrow rise" style="--d:0"><span class="rule"></span>Machine Learning Research Engineer · AI Security &amp; FinTech · Lecturer</p>
      <h1><span class="line rise" style="--d:1"><span class="honorific">Dr</span> Faithful</span><span class="line middle rise" style="--d:2">Chiagoziem</span><span class="line rise" style="--d:3">Onwuegbuche</span></h1>
      <p class="hero-statement rise" style="--d:4">Using AI to secure digital systems and investigating how AI itself can be secured.</p>
      <div class="hero-profile rise" style="--d:5" aria-label="Professional profile">
        <p>${esc(intro2)}</p>
        <p>${esc(intro3)}</p>
        <p>${esc(intro4)}</p>
        <p>I currently lead ${link('FORTRESS', 'project/fortress')} at Workday and teach at the National College of Ireland.</p>
      </div>
      <div class="hero-actions rise" style="--d:6">${btn('Explore my work', 'projects', true)}${btn('Request CV', 'contact/cv')}${btn('About me', 'about')}</div>
      <div class="rise" style="--d:7">${profileLinks(profile.links)}</div>
    </div>
    <aside class="hero-aside rise" style="--d:3" aria-label="At a glance">
      <div class="portrait-frame"><img src="${portrait}" alt="Dr Faithful Chiagoziem Onwuegbuche" width="1000" height="1449"></div>
      <div class="now"><h4><span class="pulse" aria-hidden="true"></span>Currently</h4><ul><li>Agentic AI Security Research Engineer<span>Workday</span></li><li>Associate Lecturer<span>National College of Ireland</span></li><li>Based in Ireland</li></ul><p class="quote">“My Brain is Open”<br>— Paul Erdős</p></div>
    </aside>
  </div></section>`;

  const stats = `<div class="wrap"><div class="stats hero-stats">${[['6<em>+</em>','Years of research and applied industry experience','experience'],['€275k<em>+</em>','Personally secured research funding, fellowships and scholarships','awards'],['13<em>+</em>','Peer-reviewed papers published','research/publications'],['35<em>+</em>','MSc dissertations supervised','teaching/supervision'],['1','Published patent application','project/bitcoin']].map(([v,l,route]) => `<a class="stat stat-link" href="#${route}"><strong>${v}</strong><span>${esc(l)}</span><i aria-hidden="true">↗</i></a>`).join('')}</div></div>`;

  const impactBand = `<section class="section band impact-band"><div class="wrap impact-grid"><div class="reveal">${eyebrow('Research impact')}<h2>Cited by researchers in ${esc(d.countryCount)} countries</h2><p>My publications, datasets and tools are cited by ${esc(d.institutionCount)} institutions worldwide. Explore the interactive map, citing publications and research reach.</p><div class="big-numbers">${metric('150+', 'Google Scholar citations · h-index 7')}${metric(d.countryCount, 'Countries represented')}${metric(d.institutionCount, 'Citing institutions')}</div><p class="small">${ext('Google Scholar',profile.links.find(x=>x[0]==='Google Scholar')[1])} · figures confirmed 19 Dec 2026. Geographic reach: OpenAlex snapshot, ${esc(snapshotDate(d.retrieved))}.</p><div class="hero-actions" style="margin:22px 0 0">${btn('View citation map', 'impact', true)}</div></div><div class="dotmap-wrap reveal"><canvas class="dotmap" id="dotmap" role="img" aria-label="World map of institutions citing Faithful’s research"></canvas><div class="dotmap-legend"><span><i></i>Citing institution</span><span>Base map: Natural Earth</span></div></div></div></section>`;

  const talk = `<div class="talk-hero"><a class="talk-media reveal" href="https://www.youtube.com/watch?v=WdUCwQlztzQ" target="_blank" rel="noopener noreferrer" aria-label="Watch the TEDx talk on YouTube"><img src="${assets['talk-tedx'].src}"${imageSize(assets['talk-tedx'])} alt="Faithful presenting his TEDx talk at the University of Salford" loading="lazy" decoding="async"><span class="play"><i>${icons.play}</i>Watch the talk</span></a><div class="reveal"><p class="meta"><span>TEDx</span><span>University of Salford</span><span>February 2025</span></p><h3>Can AI Secure Our Cyberspace?</h3><p>Exploring the opportunities and challenges of using AI to protect digital systems.</p><div class="talk-links">${arrowExt('Watch on YouTube', 'https://www.youtube.com/watch?v=WdUCwQlztzQ')}${arrowLink('More presentations', 'speaking')}</div></div></div>`;

  const notes = `<div class="notes-grid"><div><h3 class="col-title">News ${arrowLink('All news', 'news')}</h3>${newsRows(news.slice(0, 6))}</div><div><h3 class="col-title">From the blog ${arrowLink('All articles', 'blog')}</h3><div class="articlelist">${[articleList[5], articleList[0]].map(articleRow).join('')}</div></div></div>`;

  const closing = `<section class="band closing"><div class="wrap closing-grid"><div class="reveal">${eyebrow('Get in touch')}<h2>Let’s build secure digital systems and AI <em>worth trusting</em></h2></div><div class="closing-side reveal"><p>For research collaborations, industry opportunities, academic appointments or speaking engagements.</p><div class="hero-actions" style="margin:0">${btn('Contact me', 'contact', true)}${btn('Request a CV', 'contact/cv')}</div>${profileLinks(profile.links)}</div></div></section>`;

  return hero + stats
    + section('Professional experience', `<div class="roles">${roleCards}</div>`, {eyebrow:'Experience', action:arrowLink('Full experience', 'experience')})
    + section('Selected projects', `<div class="card-grid home-project-grid">${projects.slice(0, 4).map(card).join('')}</div>`, {eyebrow:'Selected work', lede:'Four flagship case studies spanning agentic AI security, ransomware research and financial crime analytics.', action:arrowLink('All projects', 'projects')})
    + impactBand
    + section('Recent publications', `<div class="pub-list">${pubs.slice(0, 2).map((p, i) => publication(p, i)).join('')}</div>`, {eyebrow:'Research', action:arrowLink('All publications', 'research/publications')})
    + section('Speaking & media', talk, {eyebrow:'Talks', action:arrowLink('Speaking & media', 'speaking')})
    + section('News & blog', notes, {eyebrow:'Notes'})
    + gallerySection()
    + closing;
}

// ---------- About ----------
function about() {
  const hubs = [['Research','research','Machine learning, AI security, cybercrime, and open research.'],['Industry','experience','Applied AI engineering and financial technology.'],['Teaching','teaching','Research-led teaching, academic supervision and mentorship.'],['Service','service','Community leadership and voluntary activities.']];
  return head('About me', 'Research engineer, educator and mathematically trained problem-solver.', {route:'about'})
    + `<section class="section"><div class="wrap about-grid"><figure class="about-photo reveal" style="margin:0"><img src="${portrait}" alt="Dr Faithful Chiagoziem Onwuegbuche" width="1000" height="1449" decoding="async"><figcaption>“My Brain is Open” — Paul Erdős</figcaption></figure><div class="prose reveal"><p class="lead">${intro1}</p><p>${intro2}</p><p>${intro3}</p><p>${intro4}</p><div class="hero-actions" style="margin-top:28px">${btn('Explore professional experience', 'experience', true)}${btn('Request CV', 'contact/cv')}</div></div></div></section>`
    + section('Education', timeline(education.map(x => entry(x[0], x[1], x[2], x.slice(3).filter(Boolean).map(s => `<p>${esc(s)}</p>`).join('')))), {eyebrow:'Education'})
    + section('Across research, industry and education', `<div class="tile-grid">${hubs.map(([t, id, d], i) => `<div class="tile reveal"><h3>${link(t, id)}</h3><p>${d}</p></div>`).join('')}</div>`, {eyebrow:'Explore'});
}

// ---------- Experience ----------
// Use the same skill taxonomy on the experience page and the skills page.
const technicalFocus = detail => `<p class="tools"><strong>Technical focus</strong> · ${esc(detail.direct)}</p>${detail.related ? `<p class="tools related-tools"><strong>Related CV skills</strong> · ${esc(detail.related)}</p>` : ''}`;
function experiencePage() {
  return head('Professional experience', 'Research engineering, applied machine learning, financial technology and entrepreneurship. Technical focus describes evidenced work; related CV skills complement each role.', {route:'experience'})
    + section('Industry and research', timeline(experience.map((x,i) => entry(x.date, x.title, x.org, list(x.points) + technicalFocus(experienceDetails[i]) + (x.project ? arrowLink('Related project', 'project/' + x.project) : ''), null, experienceDetails[i]))), {eyebrow:'Roles'})
    + section('Entrepreneurship and Research Commercialisation', timeline(entrepreneurship.map((x,i) => entry(x[0], x[1], x[2], `<p>${esc(x[3])}</p>` + technicalFocus(ventureDetails[i]), null, ventureDetails[i]))), {eyebrow:'Ventures'})
    + section('Academic appointments', timeline([entry('September 2022 – Present', 'Associate Lecturer (part-time)', 'National College of Ireland', `<p>Deliver research-led modules, supervise MSc dissertations and contribute to curriculum development.</p>` + technicalFocus(lecturerDetails) + arrowLink('Teaching & supervision', 'teaching'), null, lecturerDetails)]), {eyebrow:'Academia'});
}

// ---------- Projects ----------
function projectPage() {
  return head('Projects', 'Selected research, engineering and applied machine learning projects.', {route:'projects'})
    + `<section class="section"><div class="wrap"><div class="toolbar"><label class="grow">Search projects<input id="projectSearch" type="search" placeholder="Search title, technology or topic"></label><label>Research area<select id="projectCat">${selectOpts([...new Set(projects.flatMap(p => p.category))].sort(), 'All areas')}</select></label></div><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px 24px;align-items:baseline"><small id="projectCount" class="count" role="status" aria-live="polite"></small><div class="talk-links" style="margin:0 0 22px">${arrowLink('Research publications', 'research/publications')}${arrowLink('Technical skills', 'credentials')}</div></div><div class="card-grid" id="projectResults"></div></div></section>`;
}
function projectDetail(p) {
  const c = caseStudies[p.id];
  const idx = projects.indexOf(p), next = projects[(idx + 1) % projects.length];
  const nextNav = `<div class="wrap"><div class="next-project"><div><small>Next project</small><a class="title" href="#project/${next.id}">${esc(next.title)}</a></div><a class="round" href="#project/${next.id}" aria-label="Next project: ${esc(next.title)}">→</a></div></div>`;
  const back = backLink('All projects', 'projects');
  const crumb = `<a href="#projects">Projects</a><span class="sep">/</span><span>${c ? 'Case study' : 'Project'}</span>`;
  const metaDl = org => `<dl class="case-meta"><div><dt>Organisation</dt><dd>${esc(org)}</dd></div><div><dt>Status · Timeline</dt><dd>${esc(p.status)} · ${esc(p.date)}</dd></div><div><dt>Research area</dt><dd>${esc(p.category.join(' · '))}</dd></div></dl>`;
  const resources = p.links.length ? `<h2>Resources</h2><div class="resource-links">${p.links.map(([t, u]) => `<a href="${safeHref(u)}"${blank(u)}>${esc(t)} ${u.startsWith('http') ? '↗' : '→'}</a>`).join('')}</div>` : '';
  if (!c) {
    return head(p.title, p.subtitle, {back, crumb, long:true, extra:metaDl('Independent research')})
      + `<div class="wrap"><div class="detail-layout"><article class="prose"><p class="lead">${esc(p.summary)}</p><h2>My contribution</h2><p>${esc(p.contribution)}</p><h2>Approach</h2><p>${esc(p.method)}</p>${p.results.length ? `<h2>Outcomes & impact</h2>${list(p.results)}` : ''}${resources}</article><aside class="aside sticky-aside"><section><h3>Project details</h3><p>${esc(p.date)}</p><p>${esc(p.status)}</p><p>${esc(p.category.join(' · '))}</p></section><section><h3>Technologies and methods</h3><p>${esc(p.tech)}</p></section><section><h3>Explore</h3><p>${link('All projects →', 'projects')}</p><p>${link('Research output →', 'research/publications')}</p></section></aside></div></div>` + nextNav;
  }
  const f = featuredImages[p.id], a = f && assets[f[0]];
  const mediaSource = a && mediaHref(a);
  const visual = a ? `<figure class="case-figure ${f[3]}">${mediaSource ? `<a href="${mediaSource}" target="_blank" rel="noopener noreferrer" aria-label="${esc('View source: '+f[2])}"><img src="${a.src}"${imageSize(a)} alt="${esc(f[1])}" loading="lazy" decoding="async"></a>` : `<img src="${a.src}"${imageSize(a)} alt="${esc(f[1])}" loading="lazy" decoding="async">`}<figcaption>${esc(f[2])}${sourceCaption(a)}${!a.url ? ' · Illustrative, not a production architecture' : ''}</figcaption></figure>` : '';
  return head(p.title, p.subtitle, {back, crumb, long:true, extra:metaDl(c.organisation)})
    + `<div class="wrap"><div class="case-metrics reveal" style="--metric-count:${c.evidence.length}">${c.evidence.map(([v, l]) => metric(v, l)).join('')}</div>`
    + `<div class="detail-layout case-layout"><article class="prose"><p class="lead">${esc(p.summary)}</p><h2>The problem</h2><p>${esc(c.problem)}</p><h2>My contribution</h2><p>${esc(p.contribution)}</p><h2>Engineering approach</h2><p>${esc(c.implementation)}</p><ol class="case-workflow" aria-label="Engineering workflow">${c.decisions.map(([t, d], i) => `<li class="reveal"><span class="workflow-number" aria-hidden="true">${pad(i + 1)}</span><div><strong>${esc(t)}</strong><p>${esc(d)}</p></div></li>`).join('')}</ol>${visual}<h2>Outcomes &amp; impact</h2>${list(p.results)}${resources}<div class="case-scope"><h3>Context and limitations</h3><p>${esc(c.scope)}</p></div></article>`
    + `<aside class="aside sticky-aside"><section><h3>Project details</h3><p>${esc(c.organisation)}</p><p>${esc(p.status)} · ${esc(p.date)}</p><p>${esc(p.category.join(' · '))}</p></section><section><h3>Technologies and methods</h3><p>${esc(p.tech)}</p></section><section><h3>Related work</h3>${c.related.map(([t, h]) => `<p>${link(t + ' →', h)}</p>`).join('')}</section>${p.links.length ? `<section><h3>Public resources</h3>${p.links.map(([t, u]) => `<p>${ext(t + ' ↗', u)}</p>`).join('')}</section>` : ''}</aside></div></div>` + nextNav;
}

// ---------- Research ----------
function researchPage() {
  return head('Research', 'Using AI to secure digital systems and investigating how AI itself can be secured.', {route:'research'})
    + section('Research interests', `<div class="tile-grid">${researchAreas.map(([t, d], i) => `<div class="tile reveal"><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join('')}</div>`, {eyebrow:'Focus areas', lede:esc(intro2)})
    + section('Publications', `<div class="toolbar"><label class="grow">Search publications<input id="pubSearch" type="search" placeholder="Search title, author or venue"></label><label>Type<select id="pubType">${selectOpts([...new Set(pubs.map(p => p[1]))], 'All types')}</select></label><label>Year<select id="pubYear">${selectOpts([...new Set(pubs.map(p => p[0]))].sort().reverse(), 'All years')}</select></label></div><small id="pubCount" class="count" role="status" aria-live="polite"></small><div id="pubResults" class="pub-list"></div>`, {eyebrow:'Catalogue', action:arrowLink('Research impact', 'impact')});
}

// ---------- Teaching ----------
function teaching() {
  return head('Teaching & supervision', 'Research-led education in artificial intelligence, cybersecurity and technology.', {route:'teaching'})
    + section('Academic teaching', timeline([
      entry('September 2022 – Present', 'Associate Lecturer', 'National College of Ireland', `<p>I coordinate and deliver lectures, tutorials and laboratories, supervise postgraduate research, redesign curricula and assessments, and contribute to programme quality assurance.</p><h4>Postgraduate modules</h4>${list(['AI/ML in Cybersecurity','Cloud DevOpsSec','Research Methods'])}<h4>Previously taught undergraduate modules</h4>${list(['Blockchain Application Development','Information Systems Management'])}`),
      entry('January 2022 – May 2025', 'Teaching Assistant in Computer Science', 'University College Dublin, Ireland', `<p>Delivered hands-on laboratory instruction and technical tutorials for undergraduate and postgraduate cohorts totalling over 500 students.</p><h4>Modules</h4>${list(['Advanced Machine Learning','Databases','Data Analytics','Operating Systems','Ethical Hacking','Malware Analysis'])}<h4>Responsibilities</h4>${list(['Facilitated tutorials and laboratory sessions, actively troubleshooting complex student workflows in Python, SQL, Linux terminal environments and penetration testing frameworks.','Evaluated and graded coursework, laboratory exercises and programming assignments for MSc and BSc students, ensuring fair, consistent and timely moderation aligned with UCD assessment standards.','Provided academic mentoring and constructive feedback to strengthen technical understanding, problem-solving and scientific communication skills.','Collaborated with module coordinators to review learning materials, refine laboratory assignment rubrics and manage student communication through Brightspace.'])}`),
      entry('May 2015 – April 2017', 'Mathematics and Further Mathematics Teacher', 'NYSC, Abraka Grammar School, Delta State, Nigeria · Cornerstone International Secondary School, Rivers State, Nigeria', `<p>Designed and delivered curriculum-aligned lessons for over 150 secondary school students, teaching calculus, algebra, geometry and statistics.</p>${list(['Created targeted learning resources, lecture notes and assessments, translating complex mathematical theories into accessible, student-centred learning.','Organised pro bono after-school Mathematics tutorials for final-year students preparing for WASSCE, contributing to a 25% increase in departmental pass rates.','Collaborated with senior colleagues and parents to monitor student performance, deliver constructive feedback and formulate targeted intervention strategies for underperforming students.'])}`)
    ]), {eyebrow:'Teaching'})
    + section('Research supervision', `<div id="research-supervision" class="stats reveal" style="grid-template-columns:repeat(2,minmax(0,1fr));border-top:1px solid var(--line)"><div class="stat"><strong>35<em>+</em></strong><span>MSc dissertations supervised</span></div><div class="stat"><strong>4<em>+</em></strong><span>Supervised projects resulting in peer-reviewed conference publications</span></div></div><p class="reveal" style="margin:36px 0 40px;font-size:1.1rem;color:var(--ink-2)">I supervise postgraduate research in AI, machine learning, cybersecurity and FinTech, with an emphasis on research rigour, practical problem-solving and reproducibility.</p><h3 class="reveal" style="font:400 1.7rem/1.2 var(--serif);margin-bottom:18px">Selected collaborative publications in applied AI</h3><div class="pub-list">${[8,7,10,11].map(i => publication(pubs[i], i)).join('')}</div><p style="margin-top:24px">${arrowLink('View all publications', 'research/publications')}</p>`, {eyebrow:'Supervision'})
    + section('Teaching philosophy', `<div class="intro-grid"><div></div><div><p class="serifquote reveal">Genius is time-, mentor- and environment-sensitive; no learner should be left behind.</p><p class="reveal" style="color:var(--ink-2);font-size:1.08rem">I believe in learning by doing. I combine foundational concepts with hands-on laboratories, authentic problems and research-based assessments, helping students develop both theoretical understanding and professional competence. Every learner should have the opportunity to develop their abilities in a supportive environment.</p></div></div>`, {eyebrow:'Philosophy'})
    + section('Mentorship & academic service', `<p class="reveal" style="color:var(--ink-2);font-size:1.08rem">Beyond formal teaching, I mentor aspiring researchers and scientists, support students in their pursuit of scholarships and research opportunities, and contribute to academic and professional communities.</p>${arrowLink('Voluntary mentoring and service', 'service')}`, {eyebrow:'Mentorship'});
}

// ---------- Credentials, awards, service ----------
function credentials() {
  return head('Skills & credentials', 'Technical skills, recognised certifications, professional development and memberships.', {route:'credentials'})
    + section('Technical skills', `<div class="tile-grid">${skills.map(([t, d], i) => `<article class="tile reveal"><h3>${esc(t)}</h3><p>${esc(d)}</p>${skillsEvidence[t] ? `<div class="skill-evidence">${skillsEvidence[t].map(([label, route]) => arrowLink(label, route)).join('')}</div>` : ''}</article>`).join('')}</div>`, {eyebrow:'Toolkit'})
    + section('Certifications', timeline(certs.map(x => entry(x[0], x[1], x[2]))), {eyebrow:'Certified'})
    + section('Professional development', timeline(development.map(x => entry(x[0], x[1], x[2]))), {eyebrow:'Learning'})
    + section('Professional memberships', timeline(memberships.map(x => entry(x[0], x[1], ''))), {eyebrow:'Memberships'});
}
function awardsPage() {
  return head('Awards & funding', 'Research funding, fellowships, scholarships and academic recognition.', {route:'awards'})
    + section('Funding & fellowships', '<div class="funding-summary reveal"><div class="metric"><strong>€275k<em>+</em></strong><span>Personally secured research funding, fellowships and scholarships</span></div><p>Selected awards are listed below. The Photonetica commercialisation grant is a team award and is presented separately from the personal funding total.</p></div>' + timeline(awards.filter(x => !x[1].includes('Commercialisation Grant')).map(x => entry(x[0], x[1], x[2], `<p>${esc(x[3])}</p>`))), {eyebrow:'Funding'})
    + section('Collaborative funding', timeline(awards.filter(x => x[1].includes('Commercialisation Grant')).map(x => entry(x[0], x[1], x[2], `<p>${esc(x[3])}</p>`))), {eyebrow:'Team award'})
    + section('Honours & awards', timeline(honours.map(x => entry(x[0], x[1], '', `<p>${esc(x[2])}</p>`))), {eyebrow:'Recognition'});
}
function service() {
  return head('Service & leadership', 'Professional, academic and community contributions beyond my research and teaching.', {route:'service'})
    + section('Academic service', timeline([entry('January 2022 – Present', 'Scientific Reviewer', 'Journals, books and research assessment', `<p>I contribute to the scholarly community through scientific peer review and research assessment.</p><h4>Journal peer review</h4>${list(['Elsevier — Computers & Security','Elsevier — Journal of Information Security and Applications','IEEE Transactions on Artificial Intelligence','IEEE Transactions on Software Engineering','IEEE Transactions on Dependable and Secure Computing'])}<h4>Book review</h4>${list(['Palgrave Macmillan — Books on Cybersecurity & Machine Learning'])}<h4>Academic panel review</h4>${list(['Panel Reviewer for MSc candidates at the School of Computer Science and Applied Mathematics, University of the Witwatersrand, Johannesburg, South Africa.'])}<p class="small">Individual manuscript and author details remain confidential.</p>`)]), {eyebrow:'Peer review'})
    + section('Academic & professional mentorship', timeline(mentoring.slice(0, 2).map(x => entry(x[0], x[1], x[2], list(x[3])))), {eyebrow:'Mentorship'})
    + section('Governance and leadership', timeline(leadership.map(x => entry(x[0], x[1], x[2], list(x[3])))), {eyebrow:'Leadership'})
    + section('Voluntary work and community service', timeline(mentoring.slice(2).map(x => entry(x[0], x[1], x[2], list(x[3])))), {eyebrow:'Community'});
}

// ---------- Speaking ----------
// Event images are only those sourced from the existing website or the original TEDx video.
const talkImages = [null,['talk-tedx','Still from the TEDx University of Salford talk'],['talk-isaca24','Faithful speaking at ISACA Ireland in April 2024'],['talk-wimlds','WiMLDS Accra event flyer'],['photo-RIT2','Faithful presenting ransomware research during his RIT visit'],['talk-ksf','Knowledge and Skills Forum training flyer'],['talk-dcu','Machine Learning in FinTech presentation artwork'],['talk-hentrosoft','HentrosoftAI event flyer'],['talk-commonwealth','Commonwealth Scholarship Commission event flyer'],['talk-pixl','Faithful delivering the PiXL educational talk'],['talk-indaba','Faithful presenting his work at Deep Learning Indaba'],['talk-iaue','Faithful speaking at Ignatius Ajuru University'],null];
const talkMedia = i => { const f = talkImages[i]; if (!f || !assets[f[0]]) return ''; const a = assets[f[0]]; const href = mediaHref(a); const image = `<img src="${a.src}"${imageSize(a)} alt="${esc(f[1])}" loading="lazy" decoding="async">`; return href ? `<a class="talk-image" href="${href}" target="_blank" rel="noopener noreferrer" aria-label="${esc('View photograph or event artwork: ' + f[1])}">${image}</a>` : `<span class="talk-image">${image}</span>`; };
const TEDX_ID = 'WdUCwQlztzQ';
function speaking() {
  // The video loads only after the visitor asks for it: no third-party requests on page load.
  const player = `<div class="video-frame reveal" id="videoFrame"><button type="button" class="video-poster" id="videoPoster" aria-label="Play the TEDx talk: Can AI Secure Our Cyberspace?"><img src="${assets['talk-tedx'].src}"${imageSize(assets['talk-tedx'])} alt=""><span class="play"><i>${icons.play}</i>Play talk · loads YouTube</span></button></div>`;
  return head('Speaking & media', 'Selected invited talks, conference presentations, seminars and educational outreach.', {route:'speaking'})
    + section('Featured talk', `<div class="featured-talk">${player}<div class="reveal"><p class="meta"><span>February 2025</span><span>TEDx</span><span>University of Salford</span></p><h3>Can AI Secure Our Cyberspace?</h3><p>An exploration of how artificial intelligence can support cybersecurity and the challenges associated with its use.</p>${arrowExt('Watch on YouTube', 'https://www.youtube.com/watch?v=' + TEDX_ID)}</div></div>`, {eyebrow:'TEDx'})
    + section('Presentations & invited talks', timeline(talks.map((x, i) => entry(x[0], x[1], x[2], `<p>${esc(x[3])}${x[4] ? ' · ' + ext('Watch / view ↗', x[4]) : ''}</p>`, talkMedia(i)))), {eyebrow:'Archive'});
}

// ---------- Impact ----------
const countryLabel = code => { if (!code) return 'Unknown'; try { return new Intl.DisplayNames(['en-GB'], {type:'region'}).of(code) || code; } catch { return code; } };
const snapshotDate = value => { const d = new Date(value + 'T12:00:00Z'); return Number.isNaN(d.getTime()) ? 'Date not available' : d.toLocaleDateString('en-GB', {day:'numeric', month:'long', year:'numeric', timeZone:'UTC'}); };
const sourceAuthor = 'https://openalex.org/authors/A5076876566';
const paperRow = p => `<div class="citation-paper"><a href="${safeHref(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.title)}</a><div class="small muted">${esc([p.year, p.venue].filter(Boolean).join(' · '))}</div></div>`;
const topCitedRow = p => `<div class="citation-rank"><div><a href="${safeHref(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.title)}</a><div class="small muted">${esc(p.year)}</div></div><strong>${p.citations}</strong></div>`;
function impact() {
  const d = citationData, fmt = x => Number(x).toLocaleString('en-GB'), max = Math.max(...d.yearly.map(x => x.citations), 1), g = publicEngagement;
  const metrics = `<div class="wrap"><div class="impact-metrics reveal">${[[scholarMetrics.citations,'Google Scholar citations'],[scholarMetrics.hIndex,'Google Scholar h-index'],[scholarMetrics.i10Index,'Google Scholar i10-index'],[d.citingCount,'Distinct citing publications'],[d.institutionCount,'Citing institutions'],[d.countryCount,'Countries represented']].map(([v, t]) => metric(fmt(v), t)).join('')}</div><p class="notice">Headline metrics: ${ext('Google Scholar',profile.links.find(x=>x[0]==='Google Scholar')[1])}, confirmed 19 Dec 2026. Geography, citation trends and citing publications: separate ${ext('OpenAlex author profile',sourceAuthor)} snapshot retrieved ${esc(snapshotDate(d.retrieved))}.</p></div>`;
  const map = `<div class="impactlayout"><div class="mapbox reveal"><div class="maptoolbar"><div class="seg" role="group" aria-label="Map projection"><button class="active" id="view3d" type="button" aria-pressed="true">3D globe</button><button id="view2d" type="button" aria-pressed="false">2D map</button></div><button class="reset" id="resetGlobe" type="button">Reset view</button></div><canvas id="globe" tabindex="0" role="img" aria-label="Interactive world map showing the locations of OpenAlex citing institutions. Drag or use arrow keys to rotate the globe. Select countries and institutions with the adjacent controls."></canvas><div class="mapfoot"><span class="citation-dot"></span> Citing institutions · Drag to rotate; hover or select a marker for details · Natural Earth base map</div><div class="map-status" id="mapStatus" aria-live="polite">Select a marker or use the institution filter to explore citing publications.</div></div><div class="panel reveal"><h3>Geographic distribution</h3><div class="filters impact-filters"><label>Country<select id="citationCountry">${'<option value="">All countries</option>' + d.countries.map(x => `<option value="${esc(x.code)}">${esc(countryLabel(x.code))} (${x.count})</option>`).join('')}</select></label><label>Institution<select id="citationInstitution"><option value="">All institutions</option></select></label></div><div id="citationInstitutionDetails" class="citation-location-details"><p><strong>${fmt(d.locations.length)}</strong> institutions mapped using coordinates recorded by OpenAlex.</p><p><strong>${fmt(d.citingAuthors)}</strong> distinct citing authors identified in the retrieved works.</p><p class="small">Institution coordinates may represent approximate campus or city locations. Marker size reflects the number of distinct citing publications associated with an institution.</p></div></div></div>`;
  const trends = `<div class="panel-grid"><div class="panel reveal"><h3>Citations over time</h3><div class="citation-chart" role="img" aria-label="Annual citation counts from OpenAlex, ${d.yearly[0]?.year || ''} to ${d.yearly.at(-1)?.year || ''}">${d.yearly.map(y => `<div class="citation-bar"><span>${y.year}</span><div class="citation-bar-track"><div style="width:${(y.citations / max) * 100}%"></div></div><strong>${y.citations}</strong></div>`).join('')}</div><p class="small muted">Annual OpenAlex citation counts. The latest year may be incomplete.</p></div><div class="panel reveal"><h3>Most cited publications</h3><div class="citation-ranks">${d.mostCited.slice(0, 5).map(topCitedRow).join('')}</div>${arrowLink('View publication catalogue', 'research/publications')}</div><div class="panel reveal"><h3>Citing countries</h3><div class="citation-ranks">${d.countries.slice(0, 8).map(x => `<div class="citation-rank"><span>${esc(countryLabel(x.code))}</span><strong>${x.count}</strong></div>`).join('')}</div><p class="small muted">Counts are distinct papers per country; papers with international co-authors may be counted in more than one country.</p></div><div class="panel reveal"><h3>Citing institutions</h3><div class="citation-ranks">${d.institutions.slice(0, 8).map(x => `<div class="citation-rank"><div>${esc(x.name)}<div class="small muted">${esc(countryLabel(x.country))}</div></div><strong>${x.count}</strong></div>`).join('')}</div></div></div>`;
  const citing = `<p class="muted">Explore the ${d.citingCount} distinct citing publications retrieved from OpenAlex.</p><div class="toolbar"><label class="grow">Search citing publications<input id="citingSearch" placeholder="Search title, venue or institution" type="search"></label><label>Year<select id="citingYear"><option value="">All years</option>${[...new Set(d.papers.map(p => p.year).filter(Number.isInteger))].sort((a, b) => b - a).map(y => `<option value="${y}">${y}</option>`).join('')}</select></label></div><p class="count" id="citingCount" role="status" aria-live="polite"></p><div id="citingResults" class="citation-list"></div><button id="citingMore" class="btn" type="button">Show more publications</button>`;
  const open = `<div class="open-grid"><div class="panel reveal"><h3>MLRan dataset</h3><p>${g.zenodo.downloads === null ? 'Dataset downloads and views are not currently available in this snapshot.' : ''} </p>${g.zenodo.downloads !== null ? `<div class="mini-metrics">${metric(g.zenodo.downloads, 'Downloads')}${metric(g.zenodo.views, 'Views')}</div><p class="small">Retrieved ${esc(snapshotDate(g.zenodo.retrieved))}.</p>` : ''}${arrowExt('View dataset', g.zenodo.source)}</div><div class="panel reveal"><h3>MLRan on GitHub</h3><div class="mini-metrics">${metric(g.github.stars, 'Repository stars')}${metric(g.github.forks, 'Forks')}</div><p class="small">GitHub repository snapshot · ${esc(snapshotDate(g.github.retrieved))}.</p>${arrowExt('View repository', g.github.source)}</div></div><p class="notice">Metrics from different platforms are shown separately when available. Coverage may vary by source.</p>`;
  const method = `<div class="method"><p>The current snapshot uses ${ext('OpenAlex', sourceAuthor)}: ${d.worksCount} indexed works matched to my verified ORCID, citing works deduplicated by OpenAlex work identifier, and geographic data from the institutions associated with the authors of those citing works. Locations use OpenAlex coordinates, not personal addresses. Counts are not adjusted for self-citation. Some publications are indexed in other databases but are not yet represented in this snapshot.</p><p>The author profile reports ${d.citations} citation links, whilst the separate citing-work query identifies ${d.citingCount} distinct publications. A citing publication can reference more than one of my works. These figures are intentionally reported separately.</p><p>Google Scholar records via ${ext('CitationMap', 'https://github.com/ChenLiu-1996/CitationMap')} can complement OpenAlex in a future merged dataset. Google Scholar headline metrics are reported separately above. Scholar citing records have not been imported; the present map uses OpenAlex only. ${ext('OpenStreetMap Nominatim', 'https://nominatim.org/')} can be used to resolve verified institution names missing coordinates, if required. Only institutions with verified OpenAlex coordinates are displayed on the current map.</p><p class="small muted">Retrieved on ${esc(snapshotDate(d.retrieved))}. Data are a dated snapshot, not live counts. Base map: Natural Earth. OpenAlex data are available under CC0.</p></div>`;
  return head('Citations & research impact', 'Explore the reach of my research, publications, datasets and open-source contributions.', {route:'impact'})
    + metrics
    + section('Global citation reach', map, {eyebrow:'Map'})
    + section('Citation trends', trends, {eyebrow:'Trends'})
    + section('Citing publications', citing, {eyebrow:'Citing works'})
    + section('Open research impact', open, {eyebrow:'Open science'})
    + section('Data sources and methodology', method, {eyebrow:'Method'})
    + section('Research profiles', profileLinks(profile.links.filter(x => ['Google Scholar','ORCID','GitHub'].includes(x[0])).concat([['OpenAlex', sourceAuthor]])), {eyebrow:'Profiles', cls:'tight'});
}

// ---------- Writing ----------
function blog() {
  return head('Blog', 'Notes on applied AI, cybersecurity, research methods and building reproducible machine learning systems.', {route:'blog'})
    + `<section class="section"><div class="wrap"><div class="toolbar"><label class="grow">Search articles<input type="search" id="articleSearch" placeholder="Search titles and topics"></label><label>Topic<select id="articleCat">${selectOpts([...new Set(articleList.map(a => a.category))], 'All topics')}</select></label></div><small id="articleCount" class="count" role="status" aria-live="polite"></small><div id="articleResults" class="articlelist"></div></div></section>`;
}
function articlePage(a) {
  const back = backLink('All articles', 'blog');
  const crumb = `<a href="#blog">Blog</a><span class="sep">/</span><span>${esc(a.series || a.category)}</span>`;
  if (a.planned || a.external) return head(a.title, a.description, {back, crumb, long:true}) + `<div class="wrap" style="padding-block:56px">${a.external ? arrowExt('Read the original article', a.external) : '<p class="notice">Planned article; not yet published.</p>'}</div>`;
  const {body,items} = articleContents(a);
  const toc = items.length>1 ? `<section class="article-toc"><h3>In this article</h3><nav aria-label="Article contents">${items.map(x=>`<button class="toc-link level-${x.level}" type="button" data-scroll-to="${x.id}">${esc(x.label)}</button>`).join('')}</nav></section>` : '';
  const series = a.series ? articleList.filter(x => x.series === a.series && !x.planned && !x.external) : [];
  const i = series.indexOf(a);
  const related = a.related || (a.series ? [['MLRan', 'project/mlran']] : []);
  const aside = (toc || series.length || related.length) ? `<aside class="aside sticky-aside article-aside">${toc}${series.length ? `<section><h3>${esc(a.series)}</h3>${series.map((x, n) => `<p>${x.id === a.id ? `<span class="current">${pad(n + 1)} · ${esc(x.title)}</span>` : link(pad(n + 1) + ' · ' + x.title, 'article/' + x.id)}</p>`).join('')}</section>` : ''}${related.length ? `<section><h3>Related work</h3>${related.map(([label, route]) => `<p>${link(label + ' →', route)}</p>`).join('')}${a.series ? `<p>${ext('Publication ↗', 'https://doi.org/10.1016/j.jnca.2026.104475')}</p>` : ''}</section>` : ''}</aside>` : '';
  const byline = `<div class="byline"><img src="${portrait}" alt="" width="42" height="42" loading="lazy" decoding="async"><div><strong>Faithful Onwuegbuche</strong>${a.originalPublicationDate ? esc(a.date || 'Original article') : 'Draft for review'} · ${readingTime(a)} min read</div></div>`;
  return head(a.title, a.description, {back, crumb, long:true, extra:byline})
    + `<div class="wrap"><div class="detail-layout${aside ? '' : ' single-article'}"><article class="prose article-prose">${articleImage(a)?`<figure class="article-illustration">${articleImage(a)}<figcaption>Conceptual illustration</figcaption></figure>`:''}${toc?`<div class="mobile-toc">${toc}</div>`:''}${body}${series.length > 1 ? `<div class="seriesnav"><div>${series[i - 1] ? '<small>Previous article</small>' + link(series[i - 1].title, 'article/' + series[i - 1].id) : ''}</div><div>${series[i + 1] ? '<small>Next article</small>' + link(series[i + 1].title, 'article/' + series[i + 1].id) : ''}</div></div>` : ''}</article>${aside}</div></div>`;
}

// ---------- Contact ----------
function contact(isCV = false) {
  const intro = `<div class="contact-intro"><div class="reveal">${eyebrow('Email')}<a class="mail" href="mailto:${esc(profile.email)}">${esc(profile.email)}</a><p class="muted">Email me directly or connect via the professional profiles below.</p>${profileLinks(profile.links.filter(x => x[0] !== 'Email'))}</div><div class="reveal">${eyebrow('I’m glad to hear about')}<ul class="reasons">${['Industry opportunities','Research collaborations','Academic appointments and teaching','Speaking engagements','Interviews and podcasts'].map((r, i) => `<li>${esc(r)}</li>`).join('')}</ul></div></div>`;
  const forms = `<div class="contact-form-area"><div class="forms single-form"><form id="contactForm" class="formbox reveal" novalidate><h2>Send an enquiry</h2><label>Enquiry type<select id="enquiryType" name="type"><option value="general"${isCV?'':' selected'}>General enquiry</option><option value="cv"${isCV?' selected':''}>Request a CV</option><option value="speaking">Speaking Engagement</option></select></label><div class="row"><label>Name<input name="name" autocomplete="name" required maxlength="120"></label><label>Email<input name="email" type="email" autocomplete="email" required maxlength="254"></label></div><div id="generalFields"${isCV?' hidden':''}><label>Subject<input name="subject" required maxlength="180"${isCV?' disabled':''}></label><label>Message<textarea name="message" required maxlength="3000"${isCV?' disabled':''}></textarea></label></div><div id="cvFields"${isCV?'':' hidden'}><p class="small cv-description">I provide my CV directly upon request. Please include your reason for requesting it so that I can share the most relevant version.</p><div class="row"><label>Organisation<input name="organisation" autocomplete="organization" required maxlength="180"${isCV?'':' disabled'}></label><label>CV type<select name="cvtype" required${isCV?'':' disabled'}><option value="">Select a CV type</option><option>Academic CV</option><option>Industry CV</option><option>Either / unsure</option></select></label></div><label>Reason for request<textarea name="reason" required maxlength="3000" placeholder="Please describe the opportunity or purpose"${isCV?'':' disabled'}></textarea></label></div><button id="prepareContact" class="btn primary" type="submit">${isCV?'Prepare CV request':'Prepare email'}</button><small>Review your message before opening it in your email application.</small><div id="contactResult" class="formmessage" role="status" aria-live="polite" tabindex="-1"></div></form></div><p class="notice">Information entered here is not stored or transmitted. You can review your prepared message and send it through your own email application. No CV is publicly downloadable.</p></div>`;
  return head('Contact & CV requests', 'Get in touch about industry opportunities, research collaborations, teaching, speaking engagements, interviews or podcasts.', {route:'contact'})
    + section('', `<div class="contact-layout">${intro}${forms}</div>`, {cls:'contact-form-section'});
}
const newsPage = () => head('News', 'Research, professional and academic updates.', {route:'news'}) + section('Latest updates', `<div>${newsRows(news,true)}</div>`, {eyebrow:'Updates'});

// ---------- Behaviours that operate on rendered markup ----------
function bindFilters(route) {
  if (route === 'projects') {
    const update = () => {
      const q = $('#projectSearch').value.toLowerCase().trim(), cat = $('#projectCat').value;
      const items = projects.filter(p => (!cat || p.category.includes(cat)) && [p.title, p.subtitle, p.summary, p.tech, p.category.join(' '), p.status, p.contribution].join(' ').toLowerCase().includes(q));
      $('#projectCount').textContent = items.length + ' project' + (items.length !== 1 ? 's' : '');
      $('#projectResults').innerHTML = items.map(card).join('') || '<p class="empty">No matching projects.</p>';
      revealNow('#projectResults');
    };
    $('#projectSearch').addEventListener('input', update); $('#projectCat').addEventListener('change', update); update();
  }
  if (route === 'research') {
    const update = () => {
      const q = $('#pubSearch').value.toLowerCase().trim(), type = $('#pubType').value, year = $('#pubYear').value;
      const items = pubs.map((p, i) => ({p, i})).filter(({p}) => (!type || p[1] === type) && (!year || p[0] === year) && p.join(' ').toLowerCase().includes(q)).sort((a, b) => Number(b.p[0]) - Number(a.p[0]));
      $('#pubCount').textContent = items.length + ' publication' + (items.length !== 1 ? 's' : '');
      $('#pubResults').innerHTML = items.map(({p, i}) => publication(p, i)).join('') || '<p class="empty">No matching publications.</p>';
      revealNow('#pubResults');
    };
    ['pubSearch','pubType','pubYear'].forEach(id => $('#' + id).addEventListener(id === 'pubSearch' ? 'input' : 'change', update)); update();
  }
  if (route === 'blog') {
    const update = () => {
      const q = $('#articleSearch').value.toLowerCase().trim(), cat = $('#articleCat').value;
      const items = articleList.filter(a => (!cat || a.category === cat) && [a.title, a.description, a.category].join(' ').toLowerCase().includes(q));
      $('#articleCount').textContent = items.length + ' article' + (items.length !== 1 ? 's' : '');
      $('#articleResults').innerHTML = items.map(articleRow).join('') || '<p class="empty">No matching articles.</p>';
      revealNow('#articleResults');
    };
    $('#articleSearch').addEventListener('input', update); $('#articleCat').addEventListener('change', update); update();
  }
}
function revealNow(sel) { if (typeof document.querySelectorAll === 'function') $$(sel + ' .reveal').forEach(el => el.classList && el.classList.add('in')); }
function bindForms(isCV){const form=$('#contactForm'),out=$('#contactResult'),type=$('#enquiryType');
 type.value=isCV?'cv':'general';
 const toggle=()=>{const cv=type.value==='cv';for(const [id,show] of [['generalFields',!cv],['cvFields',cv]]){const el=$('#'+id);el.hidden=!show;el.querySelectorAll('input,textarea,select').forEach(field=>field.disabled=!show);}$('#prepareContact').textContent=cv?'Prepare CV request':'Prepare email';out.innerHTML='';};
 type.addEventListener('change',toggle);toggle();form.addEventListener('input',()=>{out.innerHTML='';});form.addEventListener('submit',e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));const isRequest=f.type==='cv';const speaking=f.type==='speaking';if(!['general','cv','speaking'].includes(f.type)){out.textContent='Please choose a valid enquiry type.';return;}const required=isRequest?['name','organisation','email','cvtype','reason']:['name','email','subject','message'];if(required.some(k=>!String(f[k]||'').trim())){out.innerHTML='<p class="notice">Please complete all required fields before preparing an email.</p>';return;}if(Object.entries({name:120,organisation:180,email:254,subject:180,message:3000,reason:3000}).some(([k,max])=>String(f[k]||'').length>max)){out.textContent='Please shorten the highlighted enquiry fields before preparing your email.';return;}if(isRequest&&!['Academic CV','Industry CV','Either / unsure'].includes(f.cvtype)){out.textContent='Please select a valid CV type.';return;}if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(f.email).trim())){out.innerHTML='<p class="notice">Please enter a valid email address.</p>';return;}const subject=isRequest?'CV request — '+f.cvtype:(speaking?'Speaking engagement — ':'')+f.subject.trim().replace(/[\r\n]+/g,' ');const message=isRequest?`Name: ${f.name.trim()}\nOrganisation: ${f.organisation.trim()}\nEmail: ${f.email.trim()}\nCV type: ${f.cvtype}\n\nReason for requesting the CV:\n${f.reason.trim()}`:`Name: ${f.name.trim()}\nEmail: ${f.email.trim()}\n\n${f.message.trim()}`;const url='mailto:'+profile.email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(message);out.innerHTML=`<div class="callout"><strong>Your email is ready to review.</strong><p class="small">Nothing has been sent.</p><p class="small" style="white-space:pre-wrap;overflow-wrap:anywhere">${esc('Subject: '+subject+'\n\n'+message)}</p><div class="actions"><a class="btn primary" href="${esc(url)}">Open email draft</a><button type="button" class="btn copy-email">Copy email</button></div></div>`;out.querySelector('.copy-email').onclick=function(){const button=this,txt='To: '+profile.email+'\nSubject: '+subject+'\n\n'+message;if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(()=>button.textContent='Copied').catch(()=>copyFallback(txt,button));else copyFallback(txt,button);};});if(isCV){requestAnimationFrame(()=>{$('#contactForm').scrollIntoView({block:'start'});type.focus({preventScroll:true});});}}
function copyFallback(ref, b) { const el = document.createElement('textarea'); el.value = ref; el.style.position = 'fixed'; el.style.opacity = 0; document.body.appendChild(el); el.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} el.remove(); b.textContent = ok ? 'Copied' : 'Copy unavailable'; }
const cssVar = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const landPolys = () => land.features.flatMap(f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : []);

// Interactive globe / flat map on the Impact page. Colours follow the active theme.
function globeInit() {
  const c = $('#globe'), ctx = c.getContext('2d'), rad = Math.PI / 180;
  let lon = -10, lat = 20, mode = '3d', drag = null, w = 1, h = 1, selected = '', filterCountry = '', screenMarkers = [], dragged = false;
  const locs = citationData.locations, papers = new Map(citationData.papers.map(x => [x.id, x]));
  const status = $('#mapStatus'), countrySelect = $('#citationCountry'), institutionSelect = $('#citationInstitution'), panel = $('#citationInstitutionDetails');
  const shown = () => locs.filter(x => !filterCountry || x.country === filterCountry);
  const polys = landPolys();
  let col = {}, pixels;
  const mapTexture = document.createElement('canvas'); mapTexture.width = 1440; mapTexture.height = 720;
  const tex = mapTexture.getContext('2d', {willReadFrequently:true});
  const globeTexture = document.createElement('canvas'), gtex = globeTexture.getContext('2d');
  function buildTexture() {
    col = {bg:cssVar('--map-bg'), ocean:cssVar('--map-ocean'), land:cssVar('--map-land'), grid:cssVar('--map-grid'), edge:cssVar('--map-edge'), marker:cssVar('--marker'), active:cssVar('--marker-active'), ring:cssVar('--surface')};
    tex.fillStyle = col.ocean; tex.fillRect(0, 0, 1440, 720); tex.fillStyle = col.land;
    for (const poly of polys) { tex.beginPath(); poly.forEach(ring => ring.forEach(([x, y], i) => { const a = (x + 180) * 4, b = (90 - y) * 4; i ? tex.lineTo(a, b) : tex.moveTo(a, b); })); tex.fill('evenodd'); }
    pixels = tex.getImageData(0, 0, 1440, 720).data;
  }
  function markers(pr) {
    screenMarkers = []; const groups = new Map();
    for (const x of shown()) { const pt = pr(x.lon, x.lat); if (pt[2] !== undefined && pt[2] < 0) continue; const key = Math.round(pt[0] / 4) + ':' + Math.round(pt[1] / 4); if (groups.has(key)) { const m = groups.get(key); m.items.push(x); x.papers.forEach(id => m.paperIds.add(id)); } else groups.set(key, {x:pt[0], y:pt[1], items:[x], paperIds:new Set(x.papers)}); }
    for (const m of [...groups.values()].sort((a, b) => b.paperIds.size - a.paperIds.size)) {
      const active = m.items.some(x => x.id === selected); m.r = Math.min(11, 3.6 + 1.4 * Math.sqrt(m.paperIds.size));
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r + 4 + (active ? 3 : 0), 0, Math.PI * 2); ctx.fillStyle = active ? col.active : col.marker; ctx.globalAlpha = .16; ctx.fill();
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r + (active ? 2 : 0), 0, Math.PI * 2); ctx.globalAlpha = active ? 1 : .9; ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = col.ring; ctx.lineWidth = active ? 2 : 1.2; ctx.stroke(); screenMarkers.push(m);
    }
  }
  function fillInstitutions() { const l = shown().slice().sort((a, b) => a.name.localeCompare(b.name)); institutionSelect.innerHTML = '<option value="">All institutions</option>' + l.map(x => `<option value="${esc(x.id)}">${esc(x.name)} (${x.papers.length})</option>`).join(''); if (!l.some(x => x.id === selected)) selected = ''; institutionSelect.value = selected; }
  function selectInstitution(id, zoom = false) {
    selected = id; institutionSelect.value = id; const x = locs.find(y => y.id === id);
    if (!x) { panel.innerHTML = `<p><strong>${shown().length}</strong> mapped institutions ${filterCountry ? 'in ' + esc(countryLabel(filterCountry)) : 'worldwide'}.</p><p class="small">Choose an institution or click a map marker to view its citing publications.</p>`; status.textContent = 'Select a marker or institution to explore citing publications.'; draw(); return; }
    panel.innerHTML = `<h3>${esc(x.name)}</h3><p class="small muted">${esc([x.city, countryLabel(x.country)].filter(Boolean).join(', '))} · ${x.papers.length} citing publication${x.papers.length === 1 ? '' : 's'}</p><div class="location-papers">${x.papers.map(pid => papers.get(pid)).filter(Boolean).map(paperRow).join('')}</div><p class="small">${ext('OpenAlex institution record ↗', 'https://openalex.org/' + x.id)}</p>`;
    status.textContent = x.name + ' · ' + x.papers.length + ' citing publication(s)';
    if (zoom && mode === '3d') { lon = x.lon; lat = Math.max(-85, Math.min(85, x.lat)); }
    draw();
  }
  function markerAt(e) { const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return screenMarkers.slice().sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).find(m => Math.hypot(m.x - x, m.y - y) <= m.r + 5); }
  function draw() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2), rect = c.getBoundingClientRect();
    w = Math.max(rect.width, 1); h = Math.max(rect.height, 1); c.width = Math.round(w * ratio); c.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, w, h); ctx.fillStyle = col.bg; ctx.fillRect(0, 0, w, h);
    if (mode === '2d') {
      const pw = w - 32, ph = Math.min(h - 32, pw / 2), x0 = (w - pw) / 2, y0 = (h - ph) / 2, pr = (x, y) => [x0 + (x + 180) / 360 * pw, y0 + (90 - y) / 180 * ph];
      ctx.fillStyle = col.ocean; ctx.fillRect(x0, y0, pw, ph); ctx.strokeStyle = col.grid; ctx.lineWidth = .6;
      for (let x = -180; x <= 180; x += 30) { ctx.beginPath(); ctx.moveTo(...pr(x, -90)); ctx.lineTo(...pr(x, 90)); ctx.stroke(); }
      for (let y = -60; y <= 60; y += 30) { ctx.beginPath(); ctx.moveTo(...pr(-180, y)); ctx.lineTo(...pr(180, y)); ctx.stroke(); }
      for (const poly of polys) { ctx.beginPath(); poly.forEach(ring => ring.forEach(([x, y], i) => { const p = pr(x, y); i ? ctx.lineTo(...p) : ctx.moveTo(...p); })); ctx.fillStyle = col.land; ctx.fill('evenodd'); }
      ctx.strokeStyle = col.edge; ctx.strokeRect(x0, y0, pw, ph); markers(pr); return;
    }
    const r = Math.min(w, h) * .44, cx = w / 2, cy = h / 2, phi = lat * rad;
    const pr = (x, y) => { const a = (x - lon) * rad, b = y * rad; return [cx + r * Math.cos(b) * Math.sin(a), cy - r * (Math.cos(phi) * Math.sin(b) - Math.sin(phi) * Math.cos(b) * Math.cos(a)), Math.sin(phi) * Math.sin(b) + Math.cos(phi) * Math.cos(b) * Math.cos(a)]; };
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
    const n = Math.min(620, Math.ceil(r * 2 * ratio)); globeTexture.width = globeTexture.height = n;
    const image = gtex.createImageData(n, n), dd = image.data, sp = Math.sin(phi), cp = Math.cos(phi);
    for (let y = 0; y < n; y++) { const Y = 1 - 2 * (y + .5) / n; for (let x = 0; x < n; x++) { const X = 2 * (x + .5) / n - 1, r2 = X * X + Y * Y; if (r2 > 1) continue; const Z = Math.sqrt(1 - r2), b = Math.asin(Math.max(-1, Math.min(1, Y * cp + Z * sp))), a = lon * rad + Math.atan2(X, Z * cp - Y * sp); const tx = ((Math.floor((a / rad + 180) * 4) % 1440) + 1440) % 1440, ty = Math.max(0, Math.min(719, Math.floor((90 - b / rad) * 4))), src = (ty * 1440 + tx) * 4, dst = (y * n + x) * 4; const shade = .86 + .14 * Z; dd[dst] = pixels[src] * shade; dd[dst + 1] = pixels[src + 1] * shade; dd[dst + 2] = pixels[src + 2] * shade; dd[dst + 3] = 255; } }
    gtex.putImageData(image, 0, 0); ctx.drawImage(globeTexture, cx - r, cy - r, 2 * r, 2 * r);
    const wire = pts => { ctx.beginPath(); let prev = false; for (const p of pts) { const q = pr(...p); if (q[2] >= 0) { prev ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); prev = true; } else prev = false; } ctx.stroke(); };
    ctx.strokeStyle = col.grid; ctx.globalAlpha = .7; ctx.lineWidth = .7;
    for (let x = -180; x < 180; x += 30) { const p = []; for (let y = -90; y <= 90; y += 3) p.push([x, y]); wire(p); }
    for (let y = -60; y <= 60; y += 30) { const p = []; for (let x = -180; x <= 180; x += 3) p.push([x, y]); wire(p); }
    ctx.globalAlpha = 1; ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.strokeStyle = col.edge; ctx.lineWidth = 1.2; ctx.stroke(); markers(pr);
  }
  function setMode(m) { mode = m; c.style.touchAction = m === '3d' ? 'none' : 'pan-y'; $('#view3d').classList.toggle('active', m === '3d'); $('#view2d').classList.toggle('active', m === '2d'); $('#view3d').setAttribute('aria-pressed', String(m === '3d')); $('#view2d').setAttribute('aria-pressed', String(m === '2d')); draw(); }
  buildTexture(); fillInstitutions();
  countrySelect.onchange = () => { filterCountry = countrySelect.value; selected = ''; fillInstitutions(); selectInstitution('', false); const target = shown()[0]; if (target && filterCountry && mode === '3d') { lon = target.lon; lat = Math.max(-85, Math.min(85, target.lat)); draw(); } };
  institutionSelect.onchange = () => selectInstitution(institutionSelect.value, true);
  $('#view3d').onclick = () => setMode('3d'); $('#view2d').onclick = () => setMode('2d');
  $('#resetGlobe').onclick = () => { lon = -10; lat = 20; filterCountry = ''; countrySelect.value = ''; selected = ''; fillInstitutions(); selectInstitution('', false); };
  c.addEventListener('pointerdown', e => { dragged = false; drag = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (!drag) { const m = markerAt(e); c.title = m ? m.items.map(x => x.name).join(' · ') + ' (' + m.paperIds.size + ' citing publications)' : ''; c.style.cursor = m ? 'pointer' : mode === '3d' ? 'grab' : 'default'; return; } if (Math.abs(e.clientX - drag[0]) + Math.abs(e.clientY - drag[1]) > 2) dragged = true; if (mode !== '3d') return; lon -= (e.clientX - drag[0]) * .65; lat = Math.max(-85, Math.min(85, lat + (e.clientY - drag[1]) * .65)); drag = [e.clientX, e.clientY]; queueDraw(); });
  c.addEventListener('pointerup', e => {
    if (!dragged) { const m = markerAt(e); if (m) { if (m.items.length === 1) selectInstitution(m.items[0].id); else { selected = ''; institutionSelect.value = ''; panel.innerHTML = `<h3>${m.items.length} nearby institutions</h3><p class="small">Choose an institution to see its citing publications.</p><div class="location-papers">${m.items.map(x => `<button class="map-institution" type="button" data-id="${esc(x.id)}">${esc(x.name)} · ${x.papers.length}</button>`).join('')}</div>`; panel.querySelectorAll('button[data-id]').forEach(b => b.onclick = () => selectInstitution(b.dataset.id)); status.textContent = m.items.length + ' nearby institutions · ' + m.paperIds.size + ' distinct citing publications'; draw(); } } }
    drag = null;
  });
  ['pointercancel','lostpointercapture'].forEach(ev => c.addEventListener(ev, () => drag = null));
  c.addEventListener('keydown', e => { if (mode !== '3d') return; const d = {ArrowLeft:[-10,0], ArrowRight:[10,0], ArrowUp:[0,10], ArrowDown:[0,-10]}[e.key]; if (d) { e.preventDefault(); lon += d[0]; lat = Math.max(-85, Math.min(85, lat + d[1])); draw(); } });
  let frame = 0; function queueDraw() { if (!frame) frame = requestAnimationFrame(() => { frame = 0; draw(); }); }
  const onTheme = () => { buildTexture(); draw(); };
  const obs = new ResizeObserver(queueDraw); obs.observe(c); document.addEventListener('themechange', onTheme);
  pageCleanup = () => { obs.disconnect(); document.removeEventListener('themechange', onTheme); if (frame) cancelAnimationFrame(frame); };
  draw();
}

// Dot-matrix world map for the home page: land as a halftone grid, citing institutions in the signal colour.
let landMask = null;
function dotMapInit() {
  const c = $('#dotmap'); if (!c) return;
  const ctx = c.getContext('2d');
  if (!landMask) {
    const W = 720, H = 360, off = document.createElement('canvas'); off.width = W; off.height = H;
    const o = off.getContext('2d', {willReadFrequently:true}); o.fillStyle = '#000';
    for (const poly of landPolys()) { o.beginPath(); poly.forEach(ring => ring.forEach(([x, y], i) => { const a = (x + 180) / 360 * W, b = (90 - y) / 180 * H; i ? o.lineTo(a, b) : o.moveTo(a, b); })); o.fill('evenodd'); }
    landMask = {W, H, data:o.getImageData(0, 0, W, H).data};
  }
  const groups = new Map();
  for (const x of citationData.locations) { const k = Math.round(x.lon / 3) + ':' + Math.round(x.lat / 3); const g = groups.get(k) || {lon:x.lon, lat:x.lat, n:0}; g.n += x.papers.length; groups.set(k, g); }
  const pts = [...groups.values()];
  let t0 = performance.now(), raf = 0, visible = true;
  const latTop = 80, latBot = -58;
  function draw(now) {
    const ratio = Math.min(window.devicePixelRatio || 1, 2), r = c.getBoundingClientRect(), w = Math.max(r.width, 1), h = Math.max(r.height, 1);
    if (c.width !== Math.round(w * ratio)) { c.width = Math.round(w * ratio); c.height = Math.round(h * ratio); }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, w, h);
    const proj = (lon, lat) => [(lon + 180) / 360 * w, (latTop - lat) / (latTop - latBot) * h];
    const step = Math.max(5, w / 130), dot = step * .23;
    ctx.fillStyle = 'rgba(237,232,223,.22)';
    for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) {
      const lon = x / w * 360 - 180, lat = latTop - y / h * (latTop - latBot);
      const mx = Math.floor((lon + 180) / 360 * landMask.W), my = Math.floor((90 - lat) / 180 * landMask.H);
      if (landMask.data[(my * landMask.W + mx) * 4 + 3] > 100) { ctx.beginPath(); ctx.arc(x, y, dot, 0, Math.PI * 2); ctx.fill(); }
    }
    const t = ((now || t0) - t0) / 1000, accent = '#F07B4F';
    for (const [i, p] of pts.entries()) {
      const [x, y] = proj(p.lon, p.lat), rr = Math.min(6, 2 + Math.sqrt(p.n) * .9), phase = (t * .5 + i * .137) % 1;
      ctx.beginPath(); ctx.arc(x, y, rr + phase * 12, 0, Math.PI * 2); ctx.strokeStyle = accent; ctx.globalAlpha = (1 - phase) * .45; ctx.lineWidth = 1; ctx.stroke();
      ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fillStyle = accent; ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const loop = now => { draw(now); if (visible && !reduce) raf = requestAnimationFrame(loop); };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; cancelAnimationFrame(raf); if (visible) raf = requestAnimationFrame(loop); }) : null;
  io ? io.observe(c) : loop();
  const ro = new ResizeObserver(() => draw(performance.now())); ro.observe(c);
  pageCleanup = () => { cancelAnimationFrame(raf); io && io.disconnect(); ro.disconnect(); };
}
function bindCitingPapers() {
  const q = $('#citingSearch'), y = $('#citingYear'), results = $('#citingResults'), count = $('#citingCount'), more = $('#citingMore');
  const names = new Map(citationData.institutions.map(x => [x.id, x.name])); let limit = 10;
  function update() { const term = q.value.trim().toLowerCase(); const found = citationData.papers.filter(p => (!y.value || String(p.year) === y.value) && (!term || [p.title, p.venue, ...p.institutions.map(i => names.get(i) || '')].join(' ').toLowerCase().includes(term))); results.innerHTML = found.slice(0, limit).map(paperRow).join('') || '<p class="muted">No matching publications.</p>'; count.textContent = 'Showing ' + Math.min(limit, found.length) + ' of ' + found.length + ' citing publications'; more.hidden = limit >= found.length; }
  q.oninput = y.onchange = () => { limit = 10; update(); }; more.onclick = () => { limit += 10; update(); }; update();
}
function bindGallery() {
  const carousel = $('#galleryCarousel'), dialog = $('#galleryDialog');
  if (!carousel) return;
  const stage = carousel.querySelector('.gallery-stage');
  const cards = [...stage.querySelectorAll('.gallery-card')];
  const dots = [...carousel.querySelectorAll('.gallery-dot')];
  const pause = carousel.querySelector('.gallery-pause');
  const count = cards.length;
  if (!count) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0, timer, visible = false, playing = !motion.matches;
  let keyboardFocus = false, dragging = null, suppressClick = false, trigger;

  // Restart the five-second clock after each deliberate selection. Stop while
  // off-screen, in a hidden tab, during a gesture, or while reading a photo.
  function schedule() {
    clearTimeout(timer);
    if (count > 1 && visible && playing && !keyboardFocus && !dragging && !dialog?.open && !document.hidden) {
      timer = setTimeout(() => select(galleryIndex(active+1, count), 1, false), GALLERY_INTERVAL);
    }
  }
  function syncPause() {
    if (!pause) return;
    pause.textContent = playing ? 'Pause' : 'Play';
    pause.setAttribute('aria-label', playing ? 'Pause automatic slideshow' : 'Play automatic slideshow');
  }
  function positionCards(hiddenSide) {
    cards.forEach((card, i) => {
      const position = galleryPosition(i, active, count, hiddenSide);
      card.dataset.position = position;
      card.tabIndex = i === active ? 0 : -1;
      if (position.startsWith('far-')) card.setAttribute('aria-hidden', 'true');
      else card.removeAttribute('aria-hidden');
      card.setAttribute('aria-label', (i === active ? 'Enlarge ' : 'Show ') + galleryData[i].title);
    });
  }
  function select(index, direction, manual = true) {
    index = galleryIndex(index, count);
    if (index === active) { schedule(); return; }
    const adjacent = index === galleryIndex(active + direction, count);
    const focusCard = cards.includes(document.activeElement);
    // Hidden slides enter from the same side as the next visible slide.
    // Reposition them without animation before changing the visible positions.
    stage.classList.add('gallery-no-motion');
    positionCards(direction > 0 ? 'right' : 'left');
    void stage.offsetWidth;
    if (adjacent) stage.classList.remove('gallery-no-motion');
    active = index;
    positionCards(direction > 0 ? 'left' : 'right');
    if (!adjacent) { void stage.offsetWidth; stage.classList.remove('gallery-no-motion'); }
    dots.forEach((dot, i) => dot.setAttribute('aria-pressed', String(i === active)));
    const item = galleryData[active];
    carousel.querySelector('.gallery-description').textContent = item.caption;
    carousel.querySelector('.gallery-news').setAttribute('href', '#news/'+item.news);
    if (manual) carousel.querySelector('.gallery-announcement').textContent = item.title + ', photograph ' + (active+1) + ' of ' + count;
    // Keep focus on a visible card, even if a pointer-focused slide rolls away.
    if (focusCard) cards[active].focus({preventScroll:true});
    schedule();
  }
  const step = direction => select(active + direction, direction);
  function openPhoto(card) {
    if (!dialog || typeof dialog.showModal !== 'function') return;
    const item = galleryData[active], image = dialog.querySelector('img');
    trigger = card;
    image.src = item.src; image.alt = item.alt;
    dialog.querySelector('p').textContent = item.title + ' · December 2026';
    dialog.showModal(); schedule();
  }
  cards.forEach((card, i) => card.addEventListener('click', event => {
    if (suppressClick && event.detail !== 0) { suppressClick = false; return; }
    if (i === active) openPhoto(card);
    else select(i, card.dataset.position === 'right' ? 1 : -1);
  }));
  dots.forEach((dot, i) => dot.addEventListener('click', () => select(i, i === galleryIndex(active-1, count) ? -1 : 1)));
  carousel.querySelector('.gallery-left')?.addEventListener('click', () => step(-1));
  carousel.querySelector('.gallery-right')?.addEventListener('click', () => step(1));
  pause?.addEventListener('click', () => { playing = !playing; keyboardFocus = false; syncPause(); schedule(); });
  carousel.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault(); step(event.key === 'ArrowLeft' ? -1 : 1);
  });
  carousel.addEventListener('focusin', event => { keyboardFocus = event.target.matches(':focus-visible'); schedule(); });
  carousel.addEventListener('focusout', event => { if (!carousel.contains(event.relatedTarget)) { keyboardFocus = false; schedule(); } });
  // Native vertical scrolling is kept; horizontal swipes and mouse drags roll
  // the photographs in the direction of the gesture. A drag is not a click.
  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    dragging = {id:event.pointerId, x:event.clientX, y:event.clientY};
    suppressClick = false; schedule();
  });
  function finishDrag(event) {
    if (!dragging || event.pointerId !== dragging.id) return;
    const dx = event.clientX-dragging.x, dy = event.clientY-dragging.y;
    dragging = null;
    if (event.type === 'pointerup' && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)*1.15) {
      suppressClick = true; step(dx > 0 ? -1 : 1);
    } else schedule();
  }
  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);
  dialog?.addEventListener('close', () => { trigger?.focus({preventScroll:true}); schedule(); });
  dialog?.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  function motionChanged(event) { playing = !event.matches; syncPause(); schedule(); }
  motion.addEventListener('change', motionChanged);
  document.addEventListener('visibilitychange', schedule);
  const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting; schedule();
  }, {threshold:0.15}) : null;
  if (observer) observer.observe(stage); else visible = true;
  syncPause(); schedule();
  // Releasing resources on hash-route changes prevents orphaned timers and
  // document listeners from interfering with future visits to the homepage.
  const previousCleanup = pageCleanup;
  pageCleanup = () => {
    previousCleanup(); clearTimeout(timer); observer?.disconnect();
    document.removeEventListener('visibilitychange', schedule);
    window.removeEventListener('pointerup', finishDrag);
    window.removeEventListener('pointercancel', finishDrag);
    motion.removeEventListener('change', motionChanged);
  };
}

function bindVideo() {
  const poster = $('#videoPoster'); if (!poster) return;
  poster.onclick = () => { $('#videoFrame').innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${TEDX_ID}?rel=0&autoplay=1" title="Can AI Secure Our Cyberspace? — Faithful Onwuegbuche, TEDxUniversityofSalford" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`; };
}

/* ---- init ---- (DOM wiring below this line) */
function revealInit() {
  const els = $$('#main .reveal');
  if (!('IntersectionObserver' in window)) { els.forEach(el => el.classList.add('in')); return; }
  const io = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin:'0px 0px -8% 0px', threshold:.06});
  els.forEach(el => io.observe(el));
  const prev = pageCleanup; pageCleanup = () => { prev(); io.disconnect(); };
}
function render() {
  pageCleanup(); pageCleanup = () => {};
  let hash; try { hash = decodeURIComponent(location.hash.slice(1) || 'home'); } catch { hash = 'not-found'; }
  const [route, id] = hash.split('/'); let output, active = route, title = pageTitles[route] || '';
  switch (route) {
    case 'home': output = home(); break;
    case 'about': output = about(); break;
    case 'experience': output = experiencePage(); break;
    case 'projects': output = projectPage(); break;
    case 'project': { const p = projects.find(x => x.id === id); active = 'projects'; title = p?.title || 'Project'; output = p ? projectDetail(p) : head('Project not found', '') + `<div class="wrap" style="padding:48px 0">${arrowLink('Back to projects', 'projects')}</div>`; break; }
    case 'research': output = researchPage(); break;
    case 'teaching': output = teaching(); break;
    case 'credentials': output = credentials(); break;
    case 'awards': output = awardsPage(); break;
    case 'service': output = service(); break;
    case 'speaking': output = speaking(); break;
    case 'impact': output = impact(); break;
    case 'blog': output = blog(); break;
    case 'article': { const a = articleList.find(x => x.id === id); active = 'blog'; title = a?.title || 'Article'; output = a ? articlePage(a) : head('Article not found', '') + `<div class="wrap" style="padding:48px 0">${arrowLink('Back to blog', 'blog')}</div>`; break; }
    case 'contact': output = contact(id === 'cv'); break;
    case 'news': title = 'News'; output = newsPage(); break;
    default: active = 'home'; output = head('Page not found', 'The page you were looking for has moved or no longer exists.') + `<div class="wrap" style="padding:48px 0">${arrowLink('Return home', 'home')}</div>`;
  }
  const main = $('#main'); main.innerHTML = output; main.classList.remove('page-enter'); void main.offsetWidth; main.classList.add('page-enter');
  document.body.classList.toggle('is-home', route === 'home');
  document.body.classList.toggle('is-contact', route === 'contact');
  document.title = route === 'home' ? 'Dr Faithful Chiagoziem Onwuegbuche' : title + ' | Dr Faithful Onwuegbuche';
  $$('.nav a, .index-group a').forEach(el => { const cur = el.getAttribute('href') === '#' + active; el.classList.toggle('active', cur); cur ? el.setAttribute('aria-current', 'page') : el.removeAttribute('aria-current'); });
  closeMenu(false);
  const desc = $('#main .pagehead .lede')?.textContent || 'Dr Faithful Onwuegbuche — Machine Learning Research Engineer, AI Security and FinTech, Lecturer.';
  document.querySelector('meta[name=description]').content = desc;
  document.querySelector('meta[property="og:title"]').content = document.title;
  document.querySelector('meta[property="og:description"]').content = desc;
  window.scrollTo({top:0, behavior:'instant'});
  if (initialRenderDone) main.focus({preventScroll:true});
  initialRenderDone = true;
  bindFilters(route);
  if (route === 'home') { dotMapInit(); bindGallery(); }
  if (route === 'impact') { globeInit(); bindCitingPapers(); }
  if (route === 'speaking') bindVideo();
  if (route === 'contact') bindForms(id === 'cv');
  revealInit();
  $('#progress').style.transform = 'scaleX(0)';
  if (route === 'teaching' && id === 'supervision') requestAnimationFrame(() => $('#research-supervision').scrollIntoView({block:'start'}));
  if ((route === 'experience' || route === 'news') && id) {
    const target = document.getElementById(route+'-'+id);
    if (target) requestAnimationFrame(() => { target.classList.add('in'); target.focus({preventScroll:true}); target.scrollIntoView({block:'start'}); });
  }
  if (route === 'research' && id === 'publications') requestAnimationFrame(() => $('#pubSearch').scrollIntoView({block:'center'}));
}

// Navigation, index overlay and footer
$('#nav').innerHTML = navPages.map(([id, n]) => link(n, id)).join('');
let k = 0;
$('#indexMenu').innerHTML = `<div class="wrap"><div class="index-top"><a class="brand" href="#home"><span class="mark" aria-hidden="true">FO</span><span class="name">Faithful Chiagoziem Onwuegbuche</span></a><button type="button" class="iconbtn" id="menuClose" aria-label="Close site index">${icons.close}</button></div><div class="index-body">${groups.map((g, gi) => `<div class="index-group"><h4>${esc(g.label)}</h4>${g.pages.map(([id, n]) => `<a href="#${id}" style="--i:${k++}">${esc(n)}</a>`).join('')}</div>`).join('')}</div><div class="index-foot" style="--i:${k}"><div><h4 style="color:var(--band-muted);margin-bottom:8px">Get in touch</h4><a class="mail" href="mailto:${esc(profile.email)}">${esc(profile.email)}</a></div>${profileLinks(profile.links.filter(x => x[0] !== 'Email'))}</div></div>`;
$('#footer').innerHTML = `<div class="wrap"><div class="footer-cta">${'<div><p class="eyebrow"><span class="rule"></span>Get in touch</p><h2>Let’s build secure digital systems and AI <em>worth trusting</em></h2></div>'}<div><p>For research collaborations, industry opportunities, academic appointments or speaking engagements.</p><div class="hero-actions" style="margin:0"><a class="btn primary" href="#contact">Contact me ${ARW}</a><a class="btn" href="#contact/cv">Request a CV</a></div>${profileLinks(profile.links)}</div></div><div class="footer-cols"><div class="footer-brand"><div class="contact-footer-socials">${profileLinks(profile.links)}</div><span class="name">Faithful Chiagoziem Onwuegbuche</span><p>Machine Learning Research Engineer, AI security researcher and lecturer based in Ireland.</p></div>${groups.map(g => `<div><h4>${esc(g.label)}</h4><ul>${g.pages.map(([id, n]) => `<li><a href="#${id}">${esc(n)}</a></li>`).join('')}</ul></div>`).join('')}</div><div class="colophon"><span>© 2026 Faithful Onwuegbuche · <a href="#contact">Contact &amp; CV requests</a></span><button type="button" class="totop" id="toTop">Back to top ↑</button></div></div>`;

const menu = $('#indexMenu'), menuBtn = $('#menuBtn');
function openMenu() { menu.classList.add('open'); menu.setAttribute('aria-hidden', 'false'); menuBtn.setAttribute('aria-expanded', 'true'); document.body.classList.add('menu-open'); setTimeout(() => $('#menuClose').focus(), 60); }
function closeMenu(restore = true) { if (!menu.classList.contains('open')) return; menu.classList.remove('open'); menu.setAttribute('aria-hidden', 'true'); menuBtn.setAttribute('aria-expanded', 'false'); document.body.classList.remove('menu-open'); if (restore) menuBtn.focus(); }
menuBtn.onclick = openMenu; $('#menuClose').onclick = () => closeMenu();
menu.addEventListener('click', e => { const a=e.target.closest('a'); if(a && a.getAttribute('href') === '#'+(location.hash.slice(1)||'home')) closeMenu(false); });
menu.addEventListener('keydown', e => { if (e.key !== 'Tab') return; const f = [...menu.querySelectorAll('a,button')]; const first = f[0], last = f.at(-1); if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } });
$('#toTop').onclick = () => { window.scrollTo({top:0, behavior:'smooth'}); $('#main').focus({preventScroll:true}); };
try { if (sessionStorage.getItem('faithful-preview-hidden')) $('#previewNote').hidden = true; } catch {}
$('#previewClose').onclick = () => { $('#previewNote').hidden = true; try { sessionStorage.setItem('faithful-preview-hidden', '1'); } catch {} };

// Copy-reference buttons (delegated)
document.addEventListener('click', e => {
  const jump = e.target.closest('[data-scroll-to]');
  if (jump) { const target = document.getElementById(jump.dataset.scrollTo); if (target) { target.focus({preventScroll:true}); target.scrollIntoView({block:'start'}); } return; }
  const b = e.target.closest('[data-pub]');
  if (b) { const p = pubs[Number(b.dataset.pub)]; const ref = p[3] + '. (' + p[0] + '). ' + p[2] + '. ' + p[4] + '. ' + (p[5] || ''); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ref).then(() => { b.textContent = 'Copied ✓'; }).catch(() => copyFallback(ref, b)); else copyFallback(ref, b); }
});

// Theme
let theme = document.documentElement.dataset.theme || 'light';
function setTheme() { document.documentElement.dataset.theme = theme; $('#themeBtn').innerHTML = theme === 'dark' ? icons.sun : icons.moon; $('#themeBtn').setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'); }
$('#themeBtn').onclick = () => { theme = theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('faithful-theme', theme); } catch {} setTheme(); document.dispatchEvent(new Event('themechange')); };
setTheme();

// Scroll: header hairline and reading progress on long-form pages
let ticking = false;
window.addEventListener('scroll', () => { if (ticking) return; ticking = true; requestAnimationFrame(() => {
  ticking = false; const y = window.scrollY; $('#siteHeader').classList.toggle('scrolled', y > 8);
  const r = location.hash.slice(1).split('/')[0];
  if (r === 'article' || r === 'project') { const max = document.documentElement.scrollHeight - innerHeight; $('#progress').style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`; }
}); }, {passive:true});

$('.skip').addEventListener('click', e => { e.preventDefault(); $('#main').focus(); $('#main').scrollIntoView(); });
window.addEventListener('hashchange', render);
window.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
render();

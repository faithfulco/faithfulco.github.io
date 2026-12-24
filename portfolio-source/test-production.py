#!/usr/bin/env python3
"""Dependency-free acceptance audit of the generated standalone release.
Run after each build, before deploying. This complements browser testing.
"""
import argparse
import base64
import hashlib
from html.parser import HTMLParser
import json
import re
from pathlib import Path
from urllib.parse import urlsplit, unquote
import xml.etree.ElementTree as ET

class Page(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=True)
        self.tags = []
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)

    def all(self, tag, **attrs):
        return [a for t, a in self.tags if t == tag and all(a.get(k) == v for k, v in attrs.items())]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('directory', type=Path)
    parser.add_argument('--review', action='store_true')
    args = parser.parse_args()
    root = args.directory.resolve()
    origin = 'https://faithfulo.com'
    pages = {p: Page(p.read_text(encoding='utf-8')) for p in root.rglob('*.html')}
    failures = []
    def check(ok, file, message):
        if not ok:
            failures.append(f'{file.relative_to(root)}: {message}')
    def resolve(url):
        path = root / unquote(urlsplit(url).path.lstrip('/'))
        return path / 'index.html' if path.is_dir() else path
    indexed = set()
    content_count=0
    for file, doc in pages.items():
        check(not doc.all('meta', **{'http-equiv':'refresh'}),file,'unexpected redirect page')
        check(bool(doc.all('meta', **{'http-equiv':'Content-Security-Policy'})),file,'missing generated CSP')
        check(bool(doc.all('link', rel='canonical')),file,'missing canonical metadata')
        content_count += 1
        ids = [a['id'] for _,a in doc.tags if 'id' in a]
        check(len(ids)==len(set(ids)),file,'duplicate element IDs')
        check(len(doc.all('h1'))==1,file,'expected one h1')
        check(len(doc.all('title'))==1,file,'missing/duplicate title')
        check(len(doc.all('meta',name='description'))==1,file,'missing/duplicate description')
        canon = doc.all('link',rel='canonical')[0]['href']
        robots = doc.all('meta',name='robots')[0]['content']
        if args.review:
            check('noindex' in robots,file,'review must not be indexed')
        if 'noindex' not in robots:
            indexed.add(canon)
        csp=doc.all('meta', **{'http-equiv':'Content-Security-Policy'})[0]['content']
        check("default-src 'none'" in csp and "object-src 'none'" in csp and "script-src 'self'" in csp,file,'incomplete CSP')
        if args.review:
            check("connect-src 'none'" in csp,file,'review must not permit outgoing form connections')
        check(doc.all('meta',property='og:url')[0]['content']==canon,file,'canonical and OG differ')
        og=doc.all('meta',property='og:image')[0]['content']
        check(resolve(og).is_file(),file,'share image missing')
        for tag, attrs in doc.tags:
            if 'href' in attrs or 'src' in attrs:
                url=attrs.get('href',attrs.get('src',''))
                check(not url.lower().startswith(('javascript:','vbscript:')),file,'unsafe URL')
                check(not (tag=='img' and not url.startswith('/assets/portfolio/')),file,'image is not local')
                if attrs.get('target')=='_blank':
                    check({'noopener','noreferrer'} <= set(attrs.get('rel','').split()),file,'external link missing rel')
                if url.startswith('/') and not url.startswith('//'):
                    target=resolve(url)
                    check(target.is_file(),file,'missing asset or route: '+url)
                    frag=urlsplit(url).fragment
                    if frag and target in pages:
                        check(any(a.get('id')==frag for _,a in pages[target].tags),file,'missing fragment: '+url)
                    if attrs.get('integrity') and target.is_file():
                        expected='sha384-'+base64.b64encode(hashlib.sha384(target.read_bytes()).digest()).decode()
                        check(attrs['integrity']==expected,file,'integrity mismatch: '+url)
            if tag=='img':
                check('alt' in attrs,file,'image lacks alt attribute')
                check(not attrs.get('src') or all(re.fullmatch(r'[1-9][0-9]*',attrs.get(k,'')) for k in ('width','height')),file,'image lacks intrinsic dimensions')
            if tag=='form':
                check(attrs.get('method') in ('post','dialog') and not attrs.get('action'),file,'form can transmit without confirmation')
            check(not any(k.lower().startswith('on') for k in attrs),file,'inline event handler')
        check(not doc.all('script',src=''),file,'empty script URL')
        raw=file.read_text(encoding='utf-8')
        check(not re.search(r'faithfulco\.github\.io|/post/blog-with-jupyter/',raw,re.I),file,'retired URL reference')
        for marker in ('-----BEGIN PRIVATE KEY-----','-----BEGIN RSA PRIVATE KEY-----','ghp_','github_pat_'):
            check(marker not in raw,file,'possible credential marker')
    # Scan scripts/text/metadata without printing any matched secret values.
    patterns=(r'-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----',
              r'\bgh[pousr]_[A-Za-z0-9]{30,}\b',r'\bgithub_pat_[A-Za-z0-9_]{40,}\b',
              r'\bAKIA[A-Z0-9]{16}\b',r'\bsk-(?:proj-)?[A-Za-z0-9_-]{25,}\b')
    for file in (root/'assets/portfolio').glob('*'):
        if file.suffix in ('.js','.json','.css'):
            raw=file.read_text(encoding='utf-8')
            check(not any(re.search(pattern,raw) for pattern in patterns),file,'potential credential pattern')
            check(not re.search(r'faithfulco\.github\.io|/post/blog-with-jupyter/',raw,re.I),file,'retired URL reference')
            if args.review:
                check('https://formspree.io/f/' not in raw,file,'live endpoint in review build')
    manifest = json.loads((Path(__file__).resolve().parent/'web-assets/manifest.json').read_text())
    page_text = '\n'.join(file.read_text(encoding='utf-8') for file in pages)
    for asset in manifest['assets'].values():
        if asset.get('localSource'):
            source = Path(__file__).resolve().parent/'web-assets'/asset['src']
            check(source.is_file(),root/'index.html','missing retained image source')
            if source.is_file():
                name = source.stem+'-'+hashlib.sha256(source.read_bytes()).hexdigest()[:12]+source.suffix
                check((root/'assets/portfolio'/name).is_file(),root/'index.html','missing retained published image')
                check('/assets/portfolio/'+name in page_text,root/'index.html','retained image not used on a rendered page')
    # Prevent a future accidental raw-photo or oversized-script upload. These
    # are local uncompressed file budgets, not measured Lighthouse scores.
    for file in (root/'assets/portfolio').glob('*'):
        limits={'.webp':400_000,'.woff':125_000,'.js':300_000,'.css':150_000}
        if file.suffix in limits:
            check(file.stat().st_size <= limits[file.suffix],file,'asset exceeds size budget')
    sitemap={x.text for x in ET.parse(root/'sitemap.xml').getroot().iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')}
    if not args.review:
        check(indexed==sitemap,root/'sitemap.xml','sitemap must match all indexable new content')
    else:
        check('Disallow: /' in (root/'robots.txt').read_text(),root/'robots.txt','review robots protection missing')
    for url in sitemap:
        check(resolve(url).is_file(),root/'sitemap.xml','missing sitemap page: '+url)
    check((root/'CNAME').read_text().strip()=='faithfulo.com',root/'CNAME','wrong custom domain')
    check(len(sitemap)==35,root/'sitemap.xml','unexpected sitemap size')
    # Output is generated exclusively by this site; no unapproved root folders.
    expected={'about','awards','blog','contact','credentials','experience','impact','news','privacy','projects','research','service','speaking','teaching','assets'}
    check({p.name for p in root.iterdir() if p.is_dir()}==expected,root/'index.html','unexpected output directories')
    if content_count!=37:
        failures.append(f'Expected 37 generated content/variant/404 pages; found {content_count}')
    if failures:
        raise SystemExit('\n'.join(failures))
    print(f'PASS: {content_count} HTML pages, zero compatibility pages, {len(sitemap)} sitemap entries; local targets, anchors, metadata, SRI, clean output, CSP, credential patterns and image attributes.')
if __name__=='__main__':
    main()

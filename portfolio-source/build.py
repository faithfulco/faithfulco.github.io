#!/usr/bin/env python3
"""Build the private single-file review from maintainable source files.

The output is one standalone HTML file: styles, fonts, images, data and
script are all embedded, so the preview opens offline with no build server.
"""
from pathlib import Path
import argparse, base64, hashlib, json, re

ROOT = Path(__file__).resolve().parent

# Self-hosted, subsetted web fonts (SIL Open Font Licence; see fonts/OFL-*.txt).
FONTS = [
    # family,     file,                          weight,     style
    ('Crimson', 'CrimsonText-Regular.woff',   '400',      'normal'),
    ('Crimson', 'CrimsonText-Italic.woff',    '400',      'italic'),
    ('Crimson', 'CrimsonText-SemiBold.woff',  '600',      'normal'),
    ('DM Sans', 'DMSans-var.woff',            '100 1000', 'normal'),
]


def font_faces() -> str:
    rules = []
    for family, name, weight, style in FONTS:
        data = base64.b64encode((ROOT / 'fonts' / name).read_bytes()).decode('ascii')
        rules.append(
            f"@font-face{{font-family:'{family}';src:url(data:font/woff;base64,{data}) format('woff');"
            f"font-weight:{weight};font-style:{style};font-display:swap}}"
        )
    return '\n'.join(rules)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('output', type=Path)
    args = parser.parse_args()

    text = lambda name: (ROOT / name).read_text(encoding='utf-8')
    compact = lambda name: json.dumps(json.loads(text(name)), ensure_ascii=False, separators=(',', ':'))
    portrait = 'data:image/jpeg;base64,' + base64.b64encode((ROOT / 'portrait.jpg').read_bytes()).decode('ascii')

    # Embed only the named local photographs.
    gallery = json.loads(text('gallery.json'))
    for item in gallery:
        filename = Path(item['file'])
        if filename.name != str(filename) or filename.suffix != '.webp':
            raise ValueError('Gallery entries must identify local WebP files')
        item['src'] = 'data:image/webp;base64,' + base64.b64encode(
            (ROOT / 'gallery' / filename).read_bytes()).decode('ascii')
    # The offline review uses a hash router and deliberately disables network
    # form submission. Share the production privacy content and accessibility CSS.
    app = text('site.js')
    privacy = text('production-support.js').split('function privacyPage()', 1)[1]
    # Editorial status and publication permission are separate. Approved articles
    # appear as research notes even in the private preview; the endpoint is empty.
    approved = json.loads(text('release-config.json'))['approvedArticles']
    app = "const formEndpoint = '';\nconst approvedArticles = " + json.dumps(approved) + ";\nfunction privacyPage()" + privacy + "\n" + app
    app = app.replace("'<span class=\"status draft\">Draft for review</span>'",
                      "approvedArticles.includes(a.id) ? '<span class=\"status\">Research note</span>' : '<span class=\"status draft\">Draft for review</span>'")
    app = app.replace(": 'Draft for review'} ·",
                      ": approvedArticles.includes(a.id) ? 'Research note' : 'Draft for review'} ·")
    app = app.replace("case 'news': title = 'News'; output = newsPage(); break;",
                      "case 'news': title = 'News'; output = newsPage(); break;\n    case 'privacy': title = 'Privacy'; output = privacyPage(); break;")
    app = app.replace("No CV is publicly downloadable.", "No CV is publicly downloadable. ${link('Privacy information','privacy')}.")
    app = app.replace('Contact &amp; CV requests</a></span>', 'Contact &amp; CV requests</a> · <a href="#privacy">Privacy</a></span>')
    app = app.replace("  document.body.classList.toggle('is-home', route === 'home');",
                      "  document.documentElement.classList.add('enhanced');\n  document.body.classList.toggle('is-home', route === 'home');")
    replacements = {
        '__FONTS__': font_faces(),
        '__CSS__': text('site.css') + '\n' + text('production.css'),
        '__PORTRAIT__': json.dumps(portrait),
        '__LAND__': compact('land.geojson'),
        '__ASSETS__': text('assets.js'),
        '__DATA__': text('data.js'),
        '__EXPERIENCE_DETAILS__': text('experience-details.js'),
        '__GALLERY__': json.dumps(gallery, ensure_ascii=False, separators=(',', ':')),
        '__ARTICLES__': text('articles.js'),
        '__CASE_STUDIES__': text('case-studies.js'),
        '__ENGAGEMENT__': compact('engagement.json'),
        '__CITATIONS__': compact('citations.json'),
        '__JS__': app,
    }
    html = text('template.html')
    for marker, value in replacements.items():
        assert html.count(marker) == 1, marker
        html = html.replace(marker, value)
    # Pin the inline scripts by their exact hashes. Inline CSS remains necessary
    # for the offline map and animation; remote scripts and fetch are prohibited.
    scripts = re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>', html, flags=re.S)
    if len(scripts) != 2:
        raise ValueError('Unexpected script elements in generated HTML')
    hashes = ' '.join("'sha256-" + base64.b64encode(hashlib.sha256(
        script.encode('utf-8')).digest()).decode('ascii') + "'" for script in scripts)
    csp = ("default-src 'none'; base-uri 'none'; object-src 'none'; "
           f"script-src {hashes}; style-src 'unsafe-inline'; img-src data: https:; "
           "font-src data:; frame-src https://www.youtube-nocookie.com; "
           "connect-src 'none'; form-action 'none'")
    html = html.replace('__CSP__', csp)
    args.output.write_text(html, encoding='utf-8')
    print(f'Built {args.output} ({args.output.stat().st_size:,} bytes)')


if __name__ == '__main__':
    main()

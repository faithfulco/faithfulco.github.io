#!/usr/bin/env python3
"""Refresh independent public metrics snapshots. No credentials in the website.
    python refresh_metrics.py --source github --source zenodo --source openalex
    OPENALEX_API_KEY must be configured for OpenAlex. Each source is atomic;
    failure preserves the previous snapshot and returns a non-zero status.
"""
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
import argparse, json, os, sys, tempfile
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ROOT=Path(__file__).resolve().parent
AUTHOR='A5076876566'; ORCID='0000-0001-9580-4260'
REPO='faithfulco/mlran'; RECORD='23403681'

def today(): return datetime.now(timezone.utc).date().isoformat()
def short_id(value): return str(value or '').rstrip('/').rsplit('/',1)[-1]
def get_json(url, params=None, headers=None):
    if params: url+='?'+urlencode(params)
    request=Request(url, headers={'User-Agent':'FaithfulOnwuegbuche-PortfolioMetrics/1.0','Accept':'application/json',**(headers or {})})
    with urlopen(request, timeout=30) as resp: return json.load(resp)
def save_json(path, data):
    with tempfile.NamedTemporaryFile('w',encoding='utf-8',dir=path.parent,delete=False) as out:
        json.dump(data,out,ensure_ascii=False,separators=(',',':'));out.write('\n');temp=Path(out.name)
    temp.replace(path)
def get_int(value):
    if not isinstance(value,int) or value<0: raise ValueError('Missing or invalid metric')
    return value

def github():
    h={'Accept':'application/vnd.github+json'}
    if os.getenv('GITHUB_TOKEN'): h['Authorization']='Bearer '+os.environ['GITHUB_TOKEN']
    d=get_json('https://api.github.com/repos/'+REPO,headers=h)
    if d.get('full_name','').lower()!=REPO.lower(): raise ValueError('Unexpected repository identity')
    return {'repo':REPO,'stars':get_int(d['stargazers_count']),'forks':get_int(d['forks_count']),'retrieved':today(),'source':'https://github.com/'+REPO}
def zenodo():
    d=get_json('https://zenodo.org/api/records/'+RECORD)
    if str(d.get('id'))!=RECORD: raise ValueError('Unexpected record identity')
    stats=d['stats']
    return {'record':RECORD,'views':get_int(stats['views']),'downloads':get_int(stats['downloads']),'retrieved':today(),'source':'https://zenodo.org/records/'+RECORD}

def openalex(path, **params):
    key=os.environ.get('OPENALEX_API_KEY')
    if not key: raise RuntimeError('OPENALEX_API_KEY is not configured')
    return get_json('https://api.openalex.org/'+path,params,{'Authorization':'Bearer '+key})
def pages(path, **params):
    cursor='*';seen=set();rows=[]
    while cursor:
        if cursor in seen or len(seen)>=500: raise RuntimeError('Pagination failed to complete')
        seen.add(cursor);d=openalex(path,per_page=100,cursor=cursor,**params)
        rows.extend(d['results']);cursor=d['meta'].get('next_cursor') if d['results'] else None
    if len(rows)<d['meta'].get('count',0): raise RuntimeError('Incomplete API result')
    return rows

def openalex_snapshot():
    author=openalex('authors/'+AUTHOR)
    if short_id(author.get('id'))!=AUTHOR or short_id(author.get('orcid'))!=ORCID:
        raise ValueError('OpenAlex author identity does not match the approved ORCID')
    works=pages('works',filter='author.id:'+AUTHOR,select='id,display_name,publication_year,doi,cited_by_count')
    own={short_id(w['id']):w for w in works}
    if not own: raise ValueError('No indexed works returned; preserving snapshot')
    cited={};edges=defaultdict(set)
    for id_,work in own.items():
        if not work.get('cited_by_count'): continue
        for w in pages('works',filter='cites:'+id_,select='id,display_name,publication_year,publication_date,doi,primary_location,type,authorships'):
            wid=short_id(w['id']);cited[wid]=w;edges[wid].add(id_)
    institutions={};institution_papers=defaultdict(set);country_papers=defaultdict(set);authors=set();papers=[]
    for id_,w in cited.items():
        insts=set();countries=set()
        for auth in w.get('authorships') or []:
            aid=short_id((auth.get('author') or {}).get('id'))
            if aid: authors.add(aid)
            for i in auth.get('institutions') or []:
                iid=short_id(i.get('id'));country=i.get('country_code')
                if not iid: continue
                institutions[iid]={'id':iid,'name':i.get('display_name') or iid,'country':country or ''}
                insts.add(iid);institution_papers[iid].add(id_)
                if country:countries.add(country)
        for country in countries:country_papers[country].add(id_)
        venue=((w.get('primary_location') or {}).get('source') or {}).get('display_name') or ''
        papers.append({'id':id_,'title':w.get('display_name') or 'Untitled work','year':w.get('publication_year'),'url':w.get('doi') or w['id'],'venue':venue,'type':w.get('type') or '', 'institutions':sorted(insts),'cites':sorted(edges[id_])})
    ids=list(institutions);locations=[];geo_records={}
    for start in range(0,len(ids),50):
        batch=ids[start:start+50]
        if not batch:continue
        for i in pages('institutions',filter='openalex:'+'|'.join(batch),select='id,display_name,country_code,geo'):
            geo_records[short_id(i['id'])]=i
    for id_,inst in institutions.items():
        info=geo_records.get(id_,{});geo=info.get('geo') or {};lat,lon=geo.get('latitude'),geo.get('longitude')
        if isinstance(lat,(int,float)) and isinstance(lon,(int,float)) and -90<=lat<=90 and -180<=lon<=180:
            locations.append({**inst,'city':geo.get('city') or '', 'lat':lat,'lon':lon,'papers':sorted(institution_papers[id_])})
    summary=author['summary_stats'];counts=author['counts_by_year']
    annual={int(v['year']):get_int(v['cited_by_count']) for v in counts}
    first=min([*annual,*[w['publication_year'] for w in own.values() if isinstance(w.get('publication_year'),int)]],default=datetime.now().year)
    end=datetime.now(timezone.utc).year
    top=sorted(own.values(),key=lambda w:w['cited_by_count'],reverse=True)
    return {'source':'OpenAlex','authorId':AUTHOR,'orcid':ORCID,'retrieved':today(),'sourceUpdated':str(author.get('updated_date') or '')[:10],'citations':get_int(author['cited_by_count']),'hIndex':get_int(summary['h_index']),'i10Index':get_int(summary['i10_index']),'worksCount':len(own),'citingCount':len(papers),'institutionCount':len(institutions),'countryCount':len(country_papers),'citingAuthors':len(authors),'yearly':[{'year':y,'citations':annual.get(y,0)} for y in range(first,end+1)],'mostCited':[{'title':w.get('display_name') or 'Untitled work','year':w.get('publication_year'),'citations':get_int(w['cited_by_count']),'url':w.get('doi') or w['id']} for w in top if w['cited_by_count']],'institutions':sorted([{**v,'count':len(institution_papers[k])} for k,v in institutions.items()],key=lambda x:(-x['count'],x['name'])),'countries':sorted([{'code':k,'count':len(v)} for k,v in country_papers.items()],key=lambda x:(-x['count'],x['code'])),'locations':sorted(locations,key=lambda x:x['name']),'papers':sorted(papers,key=lambda x:(-(x['year'] or 0),x['title']))}

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--source',action='append',choices=['github','zenodo','openalex']);parser.add_argument('--dry-run',action='store_true');args=parser.parse_args()
    sources=args.source or ['github','zenodo','openalex'];engagement_path=ROOT/'engagement.json';engagement=json.loads(engagement_path.read_text());failed=[]
    for src in dict.fromkeys(sources):
        try:
            if src=='openalex':
                snapshot=openalex_snapshot()
                if not args.dry_run:save_json(ROOT/'citations.json',snapshot)
            else:
                snapshot={'github':github,'zenodo':zenodo}[src]();engagement[src]=snapshot
                if not args.dry_run:save_json(engagement_path,engagement)
            print(src+': verified and '+('would refresh' if args.dry_run else 'refreshed'))
        except Exception as exc:
            # Do not log request URLs or secrets.
            print(src+': not refreshed ('+type(exc).__name__+'); previous values retained',file=sys.stderr);failed.append(src)
    return 1 if failed else 0
if __name__=='__main__':raise SystemExit(main())

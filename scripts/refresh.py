"""Refresh Toronto names. Only rebuilding the old Excel files requires xlrd."""
import argparse, csv, io, json, re
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'web/data'
def read(url):
    if not url.startswith('https://'): raise ValueError('Expected HTTPS')
    with urlopen(Request(url,headers={'User-Agent':'CoolCode.ca/PetNameWaves'}),timeout=60) as response:
        return response.read()
def norm(v): return ' '.join(str(v or '').split()).upper()
def historical(raw,settings):
    import xlrd
    sheet=xlrd.open_workbook(file_contents=raw).sheet_by_index(0)
    counts=Counter()
    for i in range(1,sheet.nrows):
        key,value=sheet.row_values(i)[:2]
        key=norm(key)
        if key and key not in settings['exclude'] and isinstance(value,(float,int)) and value>0:
            if int(value)!=value: raise ValueError('Non-integer count')
            counts[key]+=int(value)
    if not counts: raise ValueError('No historical names')
    ranks={v:1+sum(c>v for c in counts.values()) for v in set(counts.values())}
    return [[k,v,ranks[v]] for k,v in sorted(counts.items(),key=lambda t:(-t[1],t[0])) if ranks[v]<=settings['historicalLimit']]
def current(raw):
    groups=defaultdict(list)
    for r in csv.DictReader(io.StringIO(raw.decode('utf-8-sig'))):
        year=int(r['Year']); animal=r['ANIMAL_TYPE'].lower()
        name=norm(r['ANIMAL_NAME']);count=int(r['AnimalCnt']);rank=int(r['Rank'])
        if year<2020 or animal not in ('dog','cat') or not name or min(count,rank)<1: raise ValueError('Invalid row')
        groups[str(year)+'-'+animal].append([name,count,rank])
    for key,rows in groups.items():
        rows.sort(key=lambda r:(r[2],r[0]))
        if len(set(r[0] for r in rows))!=len(rows) or [r[2] for r in rows]!=list(range(1,len(rows)+1)):raise ValueError('Duplicate name or missing rank in '+key)
    if not groups: raise ValueError('Empty Toronto release')
    for y in range(2020,max(int(k[:4]) for k in groups)+1):
        for a in ('dog','cat'):
            if str(y)+'-'+a not in groups: raise ValueError('Incomplete species or year')
    return groups
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--history',action='store_true',help='Reimport annual Excel resources (requires xlrd)')
    args=parser.parse_args()
    config=json.loads((DATA/'settings.json').read_text())
    meta=json.loads(read(config['dataset']))['result']
    path=DATA/'names.json'
    old=json.loads(path.read_text()) if path.exists() else {}
    groups={k:v for k,v in old.items() if v['kind']=='historical'}
    fresh=None
    for r in meta['resources']:
        url=r['url'];match=re.fullmatch('licensed-names-for-(cats|dogs)-(....)',r['name'])
        if match and args.history:
            k=match[2]+'-'+match[1][:-1]
            groups[k]=dict(kind='historical',url=url,rows=historical(read(url),config))
        if r.get('datastore_active') and r['name']=='Licensed Dog and Cat Names Since 2020':
            fresh=url
    if not fresh:raise ValueError('City CSV missing')
    for k,rows in current(read(fresh)).items():groups[k]=dict(kind='published',url=fresh,rows=rows)
    if not any(g['kind']=='historical' for g in groups.values()):raise ValueError('Run --history to bootstrap')
    if set(old)-set(groups) or any(len(groups[k]['rows'])<len(old[k]['rows'])*.9 for k in old):raise ValueError('Coverage fell. Review the city release before replacing data.')
    stamp=datetime.now(timezone.utc).isoformat(timespec='seconds').replace('+00:00','Z')
    status=dict(checked_at=stamp,source_refresh=meta['last_refreshed'][:10],count=sum(len(g['rows']) for g in groups.values()))
    path.write_text(json.dumps(groups,ensure_ascii=False,sort_keys=True,separators=(',',':'))+'\n')
    (DATA/'status.json').write_text(json.dumps(status,indent=2)+'\n')
    print(status)
if __name__=='__main__':main()

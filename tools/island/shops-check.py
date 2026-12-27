"""Sample one straight walk to each store counter and back in a built game.

Run with Python 3.10+, Playwright and Chrome or Chromium. See shops-check.md.
Use a fresh --out after a source change. --seconds bounds each browser run.
An optional POSIX --lock serialises GPU use with other builds on this host.
"""
import argparse
from contextlib import contextmanager
from pathlib import Path
import collections
import json
import time
from playwright.sync_api import sync_playwright

@contextmanager
def exclusive(path):
    if path:
        import fcntl
        with open(path,'a') as handle:
            print('Waiting for browser slot',flush=True)
            fcntl.flock(handle,fcntl.LOCK_EX)
            yield
    else:
        yield

def write(path,value):
    path.write_text(json.dumps(value,ensure_ascii=False,indent=1)+'\n')

def progress(args,rows,total):
    fail=[r for r in rows.values() if r['fail']]
    result={'n':len(rows),'available':total,'failed':len(fail),'reached':sum(r.get('desk',False) for r in rows.values()),
            'causes':dict(collections.Counter(i for r in fail for i in r['fail'])),
            'bounds':{k:max([r.get(k,0) for r in rows.values()] or [0]) for k in ('lift','step','drift','loaded')}}
    if args.scan:
        result['probes']=51*sum('entered' in r for r in rows.values())
    if args.paired:
        opposite=[r['opposite'] for r in rows.values() if 'opposite' in r]
        result.update(oppositeReached=sum(r.get('desk',False) for r in opposite),
                      windowsBlocked=sum(d>=.305 for r in rows.values() for d in r.get('windows',[])))
    print(result,flush=True)
    write(args.out/'failures.json',fail)
    write(args.out/'summary.json',result)
    return result

def run(args):
    args.out.mkdir(parents=True,exist_ok=True)
    report=args.out/'steps.jsonl'
    session=args.out/'sites.json'
    config={'dt':1/args.hz,'offset':args.offset,'third':args.third,'tiles':args.tiles,'scan':args.scan,'paired':args.paired}
    rows={}
    if report.exists():
        for line in report.read_text().splitlines():
            r=json.loads(line)
            rows[r['index']]=r
    source=Path(__file__).with_suffix('.js').read_text()
    while True:
        errors=[]
        with exclusive(args.lock):
            start=time.monotonic()
            with sync_playwright() as pw:
                browser=pw.chromium.launch(headless=True,channel=args.channel,args=['--mute-audio'])
                try:
                    p=browser.new_page(viewport={'width':960,'height':540},locale='zh-CN')
                    p.on('pageerror',lambda e:errors.append(str(e)[:500]))
                    p.on('console',lambda m:errors.append(m.text[:600]) if m.type=='error' or 'GL_INVALID_' in m.text else None)
                    p.add_init_script("let seed0=10923;Math.random=()=>((seed0=Math.imul(1664525,seed0)+1013904223|0)>>>0)/4294967296;")
                    p.goto(args.url,wait_until='domcontentloaded',timeout=70000)
                    p.wait_for_function('!!window.__game?.island || document.querySelector("#overlay.failed")',timeout=95000)
                    if not p.evaluate('!!window.__game?.island'):
                        raise RuntimeError(errors or [p.locator('#overlay').inner_text()])
                    p.keyboard.press('Enter')
                    signature=p.evaluate(source)
                    signature['config']=config
                    if session.exists() and json.loads(session.read_text())!=signature:
                        raise ValueError('The game changed. Set --out to a different path.')
                    if not session.exists():write(session,signature)
                    allshops=signature['meta']
                    wanted=args.indexes or range(args.first,min(len(allshops),args.last))
                    if not wanted and not args.views:
                        raise ValueError('No addresses selected')
                    if any(i<0 or i>=len(allshops) for i in wanted):
                        raise ValueError('Index outside the available address range')
                    remaining=[i for i in dict.fromkeys(wanted) if i not in rows]
                    print('Boot',round(time.monotonic()-start,1),'s',signature['build'],len(allshops),'sites',len(remaining),'pending',flush=True)
                    if errors:
                        print('Browser warnings',errors[:2],flush=True)
                    if args.views:
                        for kind in args.views:
                            index=next(i for i,s in enumerate(allshops) if s[1]==kind)
                            for pose in ('street','inside','desk'):
                                row=p.evaluate('x=>auditView(x)',dict(index=index,pose=pose))
                                p.screenshot(path=str(args.out/f"{index}-{kind}-{pose}.jpg"),quality=93)
                                print(row,flush=True)
                        args.views=[]
                    if remaining:
                        cursor=0
                        with report.open('a',encoding='utf-8') as stream:
                            while cursor==0 or time.monotonic()-start<args.seconds-4:
                                block=remaining[cursor:cursor+args.batch]
                                if not block:break
                                data=p.evaluate('x=>auditBatch(x)',dict(indexes=block,budget=4300,**config))
                                for r in data['rows']:
                                    rows[r['index']]=r
                                    stream.write(json.dumps(r,ensure_ascii=False)+'\n')
                                    if r['fail']:print('FAIL',r['index'],r['id'],r['fail'],r.get('probe',[])[:1],flush=True)
                                stream.flush()
                                cursor+=len(data['rows'])
                                print(len(rows),'at',round(time.monotonic()-start,1),'s',len(data['rows']),
                                      'walks in',round(data['time']),'ms',data['heap'],'MiB',flush=True)
                        remaining=remaining[cursor:]
                finally:
                    if errors:
                        write(args.out/'browser-errors.json',errors)
                    p.close()
                    browser.close()
        result=progress(args,rows,len(allshops))
        if errors:raise RuntimeError(errors[:2])
        if not remaining:break
        if args.once:
            print(len(remaining),'addresses still pending. Resume with the same --out.')
            raise SystemExit(2)
    if result['failed']:raise SystemExit(1)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--url',required=True,help='URL printed by your Vite preview server')
    p.add_argument('--channel',default='chrome',choices=['chrome','chromium'])
    p.add_argument('--out',type=Path,default=Path('renders/entries'))
    p.add_argument('--first',type=int,default=0)
    p.add_argument('--last',type=int,default=10**6)
    p.add_argument('--indexes',nargs='+',type=int)
    p.add_argument('--views',nargs='+')
    p.add_argument('--seconds',type=int,default=106)
    p.add_argument('--lock')
    p.add_argument('--batch',type=int,default=80)
    p.add_argument('--hz',type=int,default=20)
    p.add_argument('--offset',type=float,default=0)
    p.add_argument('--tiles',type=int,default=0,help='stream this many nearby detail tiles after teleport')
    p.add_argument('--scan',action='store_true',help='probe the centre aisle in 51 places per shop')
    p.add_argument('--paired',action='store_true',help='repeat the mirrored approach and test both display windows')
    p.add_argument('--third',action='store_true')
    p.add_argument('--once',action='store_true')
    args=p.parse_args()
    if args.batch<1 or args.hz<1 or args.tiles<0:
        p.error('Expected positive --batch, positive --hz and non-negative --tiles')
    run(args)

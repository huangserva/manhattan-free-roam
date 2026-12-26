"""Simulate a full round of deliveries with the game's controller and physics.
Use after npm run build. No score, collision or target shortcuts.
"""
from argparse import ArgumentParser
from pathlib import Path
import json, sys, subprocess
from playwright.sync_api import sync_playwright

here=Path(__file__).resolve().parent
parser=ArgumentParser(description=__doc__)
parser.add_argument('--root',type=Path)
parser.add_argument('--url')
parser.add_argument('--fps',type=int,nargs='+',default=[30])
parser.add_argument('--out',type=Path)
cfg=parser.parse_args()
if not all(10<=n<=120 for n in cfg.fps):
    parser.error('Choose rates in the range 10–120')
server=None
try:
    if not cfg.url:
        server=subprocess.Popen([sys.executable,'-u',str(here/'local.py'),
            '--winter','--no-open']+(['--root',str(cfg.root)] if cfg.root else []),
            stdout=subprocess.PIPE,text=True)
        cfg.url=server.stdout.readline().strip()
    errors=[]
    results=[]
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
        try:
            for rate in cfg.fps:
                p=b.new_page(viewport=dict(width=960,height=540),locale='zh-CN')
                p.on('pageerror',lambda err: errors.append(str(err)))
                p.on('console',lambda m: errors.append(m.text[:380]) if m.type=='error' else None)
                p.goto(cfg.url,wait_until='domcontentloaded',timeout=150000)
                p.wait_for_function('!!window.__game?.winter',timeout=180000)
                p.locator('#overlay-text').click()
                result=p.evaluate((here/'delivery.js').read_text(encoding='utf-8'),{'fps':rate})
                results.append(result)
                p.close()
                if cfg.out:
                    cfg.out.write_text(json.dumps(results,indent=2)+'\n',encoding='utf-8')
                status=result['result']
                print(rate, status, round(result['route'],2), result['faults'][:4], flush=True)
                assert not errors,errors
                assert not result['error'] and not result['faults']
                assert status['won'] and status['delivered']==status['total']==12
                assert status['round']==result['start']['round']==1
                assert len(result['drops'])==12 and all(d['claimed'] for d in result['drops'])
                assert status['missed']==0
        finally:
            b.close()
finally:
    if server:
        server.terminate()
        server.wait(timeout=10)

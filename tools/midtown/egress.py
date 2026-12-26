"""Standalone regression for approach/egress. Run after npm run build."""
from pathlib import Path
import subprocess,sys,json
from argparse import ArgumentParser
from playwright.sync_api import sync_playwright
D=Path(__file__).resolve().parent
parser=ArgumentParser(description=__doc__)
parser.add_argument('--rays',type=int,default=96,help='approach angles per object')
parser.add_argument('--out',type=Path,default=Path('egress.json'))
cfg=parser.parse_args()
if cfg.rays<1:parser.error('choose at least one ray per object')
script=D/'local.py'
p=subprocess.Popen([sys.executable,'-u',str(script),'--winter','--no-open'],stdout=subprocess.PIPE,text=True)
try:
 url=p.stdout.readline().strip()
 with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True,args=['--mute-audio','--disable-background-timer-throttling','--enable-unsafe-swiftshader'])
    try:
      page=b.new_page(viewport={'width':1152,'height':648})
      errs=[]
      page.on('pageerror',lambda e:errs.append(str(e)[:256]))
      page.on('console',lambda m:errs.append(m.text[:160]) if m.type=='error' else None)
      page.add_init_script('let seed0=10923;Math.random=()=>((seed0=Math.imul(1664525,seed0)+1013904223|0)>>>0)/4294967296;')
      page.goto(url,wait_until='domcontentloaded',timeout=120000)
      page.wait_for_function('!!window.__game?.winter', timeout=120000)
      page.evaluate('()=>__game.audio.setMuted(true)')
      page.locator('#overlay-text').click()
      page.evaluate('''async ()=>{
          const g=__game;
          g.recorder.playStart({width:1152,height:648,dark:true});
          await g.study.prepare();
          if(!g.xmas.gifts.running)g.xmas.gifts.begin(g.player.colliders,g.player.pos);
          g.recorder.playTick(1/30,null,true);
      }''')
      print('loaded',flush=True)
      js=(D/'egress.js').read_text()
      result=page.evaluate(js[js.index('async ('):],dict(rays=cfg.rays))
      result['errors']=errs
      cfg.out.write_text(json.dumps(result,indent=2,ensure_ascii=False))
      print(result['stats'],len(result['fail']),errs,flush=True)
      if result['fail']:print(result['fail'][:2])
      assert result['stats']['attempted']>0 and not result['fail'] and not errs
    finally:
      b.close()
finally:
 p.terminate()
 p.wait(timeout=10)

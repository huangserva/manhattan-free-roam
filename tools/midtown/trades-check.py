"""Interact with each shop through Chromium. Serve tools/midtown/trades.html via Vite.
    python3 tools/midtown/trades-check.py --url http://127.0.0.1:5183 --shots /tmp/counters
"""
import argparse
import json
from pathlib import Path
import subprocess
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
parser=argparse.ArgumentParser()
parser.add_argument('--url',default='http://127.0.0.1:5183')
parser.add_argument('--shots',type=Path)
parser.add_argument('--seed',type=int,default=1227)
parser.add_argument('--controls',nargs='+',default=['keys','touch'],choices=['touch','keys','mouse','art'])
parser.add_argument('--langs',nargs='+',default=['zh','en'],choices=['zh','en'])
parser.add_argument('--layout',action='store_true')
parser.add_argument('--only',nargs='+',help='Restrict the interactive run to these shop kinds.')
cfg=parser.parse_args()
if cfg.shots: cfg.shots.mkdir(parents=True,exist_ok=True)
paths=json.loads(subprocess.check_output(['node',str(HERE/'trades-route.mjs'),str(cfg.seed)]))
shops=dict(cafe='The Lantern',florist='Wintergreen',bakery='Russet',toys='Arcadia',
           records='Atlas Records',pharmacy='Bright Pharmacy',books='Marlowe',photo='Night Film',
           garage='Fleetwood',bikes='West Side Cycles',gallery='Studio Oak',theatre='The Roxy',
           diner='Eastside Diner',music='Night Music',clock='Bell',hotel='Hotel Aster',
           stoop='The Alders',patisserie='Fête',cinema='Mercury')
issues=[]
report=[]
screens={}

MEASURE="""d=>{
      const errors=[], boxes=[d,...d.querySelectorAll('header,h2,p,.trade-feedback,button,.trade-controls span,footer')];
      for(const b of boxes){
        const r=b.getBoundingClientRect();
        if(b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+2||
           r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)
          errors.push([b.tagName,b.className,b.innerText.slice(0,50),r.x,r.y,r.width,r.height,b.scrollWidth,b.scrollHeight]);
      }
      return errors;
    }"""

def audit(page,tag):
    fault=page.locator('dialog[open]').evaluate(MEASURE)
    if fault:
        issues.append([tag,fault])
        if cfg.shots and len(issues)<10:
            page.screenshot(path=cfg.shots/('fault-'+str(len(issues))+'.jpg'))

def shot(page,tag,whole=False):
    if not cfg.shots: return
    opts=dict(path=cfg.shots/(tag+'.jpg'),quality=91)
    if whole: page.screenshot(**opts)
    else: page.locator('dialog[open]').screenshot(**opts)

def launch(browser,lang,mode):
    touch=mode in ('touch','art')
    width,height=(390,844) if touch else (1366,768)
    ctx=browser.new_context(has_touch=touch,is_mobile=touch,viewport=dict(width=width,height=height),
                            locale='zh-CN' if lang=='zh' else 'en-US',device_scale_factor=1)
    p=ctx.new_page()
    p.set_default_timeout(11000)
    p.on('console',lambda msg:issues.append(['console',msg.text[:222]]) if msg.type=='error' else None)
    p.on('pageerror',lambda msg:issues.append(['page',str(msg)[:222]]))
    p.goto(cfg.url.rstrip('/')+'/tools/midtown/trades.html?lang='+lang)
    p.wait_for_function('!!window.counter')
    assert set(p.evaluate('counter.names'))==set(paths)
    assert not p.evaluate('counter.open("constructor",0)')
    return ctx,p

def check_layout(browser,lang,mode):
    ctx,p=launch(browser,lang,mode)
    p.emulate_media(reduced_motion='reduce')
    sizes=[(320,480),(320,568),(360,640),(390,844),(430,932),(568,320),(667,375),(740,360),(844,390),
           (932,430),(896,414),(1024,768),(1366,768),(1440,900),(455,517),(936,702),(960,540),(868,512),
           (360,554),(509,535),(562,571),(671,511)]
    probe="""seed=>{
        const measure="""+MEASURE+""";
        return counter.names.map(kind=>{
          if(!counter.open(kind,seed,'WASHINGTON SQUARE STATION')) throw Error('open '+kind);
          const issues=measure(document.querySelector('dialog[open]'));
          counter.session.close();
          return [kind,issues];
        });
    }"""
    for w,h in sizes:
        p.set_viewport_size({'width':w,'height':h})
        for k,fault in p.evaluate(probe,cfg.seed):
            tag=f'{lang}/{mode}/{k}/{w}x{h}'
            report.append(tag)
            if fault:
                issues.append([tag,fault])
                if cfg.shots and len(issues)<6:
                    p.evaluate('v=>counter.open(...v)',[k,cfg.seed,'WASHINGTON SQUARE STATION'])
                    p.screenshot(path=cfg.shots/('fault-'+str(len(issues))+'.jpg'))
                    p.evaluate('counter.session.close()')
    ctx.close()
    print(lang,mode,'layout',len(sizes)*len(paths),'issues',len(issues),flush=True)

def interact(browser,lang,mode):
    ctx,p=launch(browser,lang,mode)
    touch=mode in ('touch','art')
    def activate(b):
        if touch: b.tap()
        else: b.click()
    def point_at(position):
        return [position['x']+position['width']/2,position['y']+position['height']/2]
    def artwork(kind,index):
        # Swiping sends an action through the stable SVG, without a hit box.
        if kind in ('cinema','diner') or kind=='photo' and index<2:
            x,y=point_at(p.locator('.trade-print').bounding_box())
            dx,dy=[(-43,0),(43,0),(0,-43),(0,43)][index]
            p.mouse.move(x,y)
            p.mouse.down()
            p.mouse.move(x+dx,y+dy)
            p.mouse.up()
            return
        # Read the live hit target atomically. A pouring frame can replace
        # every child of the stable SVG between two locator calls.
        box=p.evaluate("""i=>{
          const button=document.querySelector('.trade-print [data-press="'+i+'"]');
          return button?.getBoundingClientRect().toJSON();
        }""",index)
        if box: p.touchscreen.tap(*point_at(box))
        else: activate(pad.nth(index))
    selected=cfg.only or list(paths)
    for n,kind in enumerate(selected,1):
        moves=paths[kind]
        if touch:
            w,h=(844,390) if n%2 else (390,844)
            p.set_viewport_size({'width':w,'height':h})
        tag=lang+'-'+mode+'-'+kind
        assert p.evaluate('v=>counter.open(...v)',[kind,cfg.seed,shops[kind]])
        assert not p.evaluate('counter.open("cafe",345)')
        pad=p.locator('.trade-controls button')
        p.wait_for_timeout(225)
        audit(p,tag)
        if mode=='keys' and lang=='zh' or mode=='touch' and lang=='en':
            shot(p,tag)
        for i,move in enumerate(moves):
            if isinstance(move,str):
                if move=='appear':
                    p.wait_for_function('''()=>/轮到你了|Your turn/.test(document.querySelector(".trade-feedback").textContent)''')
                elif move.startswith('oven'):
                    p.wait_for_function("i=>!!document.querySelector('.trade-cue[data-index=\"'+i+'\"]')",arg=move[-1])
                else:
                    # Sample every animation frame. Locator.wait_for uses
                    # exponential backoff and can miss a whole timing window.
                    p.wait_for_function("()=>!!document.querySelector('.trade-controls button.trade-cue')")
                continue
            if mode=='keys':
                if kind in ('cinema','diner','bikes') or kind=='photo' and move<2:
                    p.keyboard.press(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'][move])
                elif kind in ('patisserie','cafe'): p.keyboard.press('q')
                else: p.keyboard.press(str(move+1))
            elif mode=='art':
                artwork(kind,move)
                if i==1 and kind in ('florist','toys','books','hotel','diner'):
                    p.set_viewport_size(dict(width=h,height=w))
                    audit(p,tag+'-rotate')
            else: activate(pad.nth(move))
            if i==len(moves)//2 and kind in ('gallery','books','toys','clock','hotel','florist') and lang=='zh' and mode=='keys':
                shot(p,tag+'-mid',True)
        if p.locator('.trade-complete[open]').count()!=1:
            shot(p,tag+'-unfinished',True)
            raise AssertionError((tag,p.locator('.trade-feedback').text_content()))
        assert p.evaluate('counter.orders.length')==n,(tag,'awards')
        assert p.evaluate('counter.orders.at(-1).kind')==kind
        audit(p,tag+'-won')
        if mode=='keys' and lang=='zh':
            p.wait_for_timeout(450 if kind!='toys' else 2020)
            shot(p,tag+'-won')
        # Replay starts a fresh order, without an automatic award.
        if mode=='keys':
            if kind=='cafe':
                p.keyboard.press('Tab')
                p.wait_for_timeout(361)
                p.keyboard.press('Enter')
            else: p.keyboard.press('Escape')
        elif kind=='cafe': activate(p.locator('[data-repeat]'))
        else: activate(pad.first)
        if kind=='cafe':
            assert p.evaluate('counter.session.active')
            assert p.locator('.trade-complete').count()==0
            assert p.evaluate('counter.orders.length')==n
            activate(p.locator('[data-leave]'))
        assert not p.evaluate('counter.session.active')
        assert p.evaluate('counter.history.length')==n
        assert p.evaluate('counter.missed')==[]
        print(tag,'pass',len(moves),'steps',flush=True)
        report.append(tag)
    p.evaluate('counter.session.dispose()')
    assert not p.evaluate('counter.open("cafe",42)')
    assert p.locator('dialog').count()==0
    ctx.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,channel='chrome',args=['--mute-audio'])
    try:
        for language in cfg.langs:
            for controls in cfg.controls:
                if cfg.layout: check_layout(browser,language,controls)
                else: interact(browser,language,controls)
    finally:
        if cfg.shots:
            (cfg.shots/('layout-report.json' if cfg.layout else 'play-report.json')).write_text(json.dumps(
                dict(seed=cfg.seed,browser=browser.version,checks=report,issues=issues),indent=2,ensure_ascii=False))
        browser.close()
assert not issues,issues[:4]
print('Checks passed.')

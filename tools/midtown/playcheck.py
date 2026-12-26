"""Play by keyboard and real requestAnimationFrame. No command-line capture loop,
no recorder, no in-game test hooks to move the player. Chrome is muted.
"""
import argparse
from pathlib import Path
import subprocess
import sys
import time
import json
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent

def run(b,url,cfg):
    errors = []
    p=b.new_page(viewport={'width':1280,'height':720},device_scale_factor=1)
    p.on('console', lambda m: errors.append(m.text[:390]) if m.type=='error' or 'GL_INVALID_' in m.text else None)
    p.on('pageerror', lambda m:errors.append(str(m)[:390]))
    p.set_default_timeout(24000)
    t=time.monotonic()
    p.goto(url,wait_until='domcontentloaded',timeout=60000)
    p.wait_for_function('!!window.__game?.winter',timeout=120000)
    data={'load':round(time.monotonic()-t,3),'checks':[],'errors':errors}
    p.evaluate("""()=>{
      const g=window.__game,s=g.player;g.audio.setMuted(true);
      const gl=g.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
      window.sampleFrames=async n=>{
        const times=[],scale=[];let body=0,cam=0;
        const pos=s.pos.clone(),t0=performance.now(),h=g.env.uTime.value;
        for(let i=0;i<n;i++){
          const t=await new Promise(requestAnimationFrame);
          times.push(t);scale.push(g.post.scale);
          const {x,y,z}=s.pos,k=g.camera.position;
          if(s.colliders.contacts.hit(x,z,y-1.687,y+.12,.325))body++;
          if(s.colliders.contacts.hit(k.x,k.z,k.y-.055,k.y+.055,.05))cam++;
        }
        const intervals=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
        return {n,body,cam,elapsed:performance.now()-t0,h:g.env.uTime.value-h,
          fps:1000*(n-1)/(times[n-1]-times[0]),scale:[Math.min(...scale),Math.max(...scale)],
          median:intervals[Math.floor(.50*intervals.length)],p95:intervals[Math.floor(.95*intervals.length)],
          distance:s.pos.distanceTo(pos),mode:s.mode,active:s.active};
      };
      window.device=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
      window.hudText=()=>document.querySelector('#winter-route').innerText;
    }""")
    k=p.keyboard
    data['gpu']=p.evaluate('()=>window.device')
    print('Loaded',data['load'],data['gpu'],flush=True)
    p.locator('#overlay-text').click()
    p.wait_for_function('()=>__game.player.active&&!__game.recorder.busy')
    def check(tag):
        out=p.evaluate("""()=>{const g=__game,s=g.player,c=s.colliders,f=c.contacts,k=g.camera.position;
           return {hud:hudText(),n:g.winter.count,posted:g.winter.posted,mode:s.mode,body:f.hit(s.pos.x,s.pos.z,s.pos.y-1.68,s.pos.y+.11,.33),cam:f.hit(k.x,k.z,k.y-.04,k.y+.04,.048),night:g.env.uNight.value,active:s.active};}""")
        data['checks'].append([tag,out])
        print(tag,out['n'],out['posted'],out['body'],out['cam'],flush=True)
        assert out['active'] and not out['body'] and not out['cam'],(tag,out)
        if cfg.shots:
            cfg.shots.mkdir(parents=True,exist_ok=True)
            p.screenshot(path=str(cfg.shots/(tag+'.jpg')),quality=88)
        return out
    check('begin')
    k.press('q')
    assert not p.evaluate("()=>__game.winter.count||__game.winter.posted")
    p.evaluate('()=>sampleFrames(52)')
    k.down('w')
    try:
        data['walk']=p.evaluate('()=>sampleFrames(185)')
    finally:
        k.up('w')
    print('Real-time street',data['walk'],flush=True)
    assert data['walk']['distance']>4 and not (data['walk']['body'] or data['walk']['cam'])
    check('walk')
    k.press('6')
    k.down('w')
    try:
        p.wait_for_function('()=>__game.player.speed>1')
        p.wait_for_function('()=>__game.player.speed<.08')
    finally:k.up('w')
    k.press('q')
    assert not check('early')['posted']
    def approach(site):
        k.press('2')
        p.wait_for_function("()=>/穿过玻璃门|glass doors/.test(hudText())")
        k.down('w')
        try:
            p.wait_for_function("""site=>{
                const strip=document.getElementById('winter-action');
                return strip&&!strip.hidden&&strip.dataset.shop===site;
            }""",arg=str(site))
        finally:k.up('w')
        p.wait_for_function("()=>__game.player.speed<.06")
        assert p.evaluate("()=>__game.winter.inShop")
    def ready():
        p.wait_for_function("""()=>{
            const strip=document.getElementById('winter-action');
            return !strip.hidden&&strip.dataset.ready==='true';
        }""")
    def collected(n):
        p.wait_for_function('n=>__game.winter.count===n',arg=n)
        k.press('q')
        p.wait_for_function("()=>document.querySelector('#winter-action').hidden")
        assert check('shop-'+str(n))['n']==n
    # The wrong cover cannot stamp the postcard. The interface can be
    # hidden and restored, and a change of camera keeps the same selection.
    approach(1)
    check('books')
    k.press('q')
    assert p.evaluate('()=>__game.winter.count===0')
    k.press('h')
    p.wait_for_function("()=>document.body.classList.contains('no-hud')")
    k.press('h')
    p.wait_for_function("()=>!document.body.classList.contains('no-hud')")
    k.press('ArrowLeft')
    k.press('ArrowRight')
    k.press('ArrowRight')
    ready()
    k.press('c')
    k.press('c')
    k.press('q')
    collected(1)
    # A tap, walking away with Q held and releasing after focus loss must
    # all fail. On return the clockwork should be at rest and fully usable.
    approach(4)
    k.press('q')
    assert p.evaluate('()=>__game.winter.count===1')
    k.down('q')
    try:
        ready()
        k.down('s')
        try:p.wait_for_function('()=>!__game.winter.inShop')
        finally:k.up('s')
    finally:k.up('q')
    assert p.evaluate("()=>__game.winter.count===1&&!__game.player.keys.has('KeyQ')")
    approach(4)
    k.down('q')
    try:
        ready()
        p.evaluate("()=>window.dispatchEvent(new Event('blur'))")
    finally:k.up('q')
    assert p.evaluate('()=>__game.winter.count===1')
    approach(4)
    k.down('q')
    try:
        ready()
        assert check('wound')['n']==1
    finally:k.up('q')
    collected(2)
    approach(10)
    check('press')
    for _ in range(3):
        ready()
        k.press('q')
        if p.evaluate('()=>__game.winter.count===3'):break
    collected(3)
    k.press('6')
    p.wait_for_function("()=>__game.player.onGround && /按住 W 走近红邮筒|Hold W to approach/.test(hudText())")
    k.press('q')
    assert not check('approach-mailbox')['posted']
    p.wait_for_function("()=>__game.encounters.active==='post' && !!document.querySelector('.finds-small')")
    k.press('j')
    p.wait_for_function("()=>!!document.querySelector('.finds-open')")
    k.press('j')
    p.wait_for_function("()=>!!document.querySelector('.finds-small')")
    k.down('w')
    try:p.wait_for_function("()=>/按 Q 寄出明信片|Post your card/.test(hudText())")
    finally:k.up('w')
    p.wait_for_function("()=>__game.player.speed<.06")
    check('mail')
    k.press('q')
    p.wait_for_function("()=>__game.winter.posted&&document.body.classList.contains('winter-finale')")
    data['fireworks']=p.evaluate('()=>sampleFrames(46)')
    assert check('sent')['posted']
    p.wait_for_function("""()=>!document.body.classList.contains('winter-finale') &&
        __game.encounters.active==='post' && !!document.querySelector('.finds:not(.finds-small):not([hidden])')""")
    check('relay')
    k.press('3')
    k.press('t')
    p.wait_for_function("()=>__game.env.uNight.value<.01")
    check('daytime')
    k.press('5')
    p.wait_for_function('()=>__game.study.roof.on&&__game.player.onGround')
    check('roof')
    k.press('1')
    p.wait_for_function('()=>__game.player.onGround&&__game.study.avenue.on')
    k.press('c')
    p.wait_for_function('()=>__game.player.thirdPerson===false')
    check('return')
    p.close()
    assert not errors,errors
    return data

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--out',type=Path)
    cli.add_argument('--shots',type=Path)
    cli.add_argument('--lang',choices=['zh','en'],default='zh')
    cfg=cli.parse_args()
    server=subprocess.Popen([sys.executable,'-u',str(HERE/'local.py'),'--winter','--no-open'],stdout=subprocess.PIPE,text=True)
    try:
        url=server.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:')
        url=url.replace('lang=zh','lang='+cfg.lang)
        with sync_playwright() as pw:
            browser=pw.chromium.launch(channel='chrome',headless=True,args=['--mute-audio','--disable-background-timer-throttling'])
            try:result=run(browser,url,cfg)
            finally:browser.close()
        if cfg.out:cfg.out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    finally:
        server.terminate()
        server.wait(timeout=10)

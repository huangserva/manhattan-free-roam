"""Exercise the actual pad with Chromium touch events, no teleports via JS.
Tests layouts and input dispatch only. Use a real phone for thermal/GPU checks.
"""
from argparse import ArgumentParser
from pathlib import Path
from subprocess import Popen, PIPE
import sys
from playwright.sync_api import sync_playwright


def run(browser, url, cfg):
    errors = []
    ctx = browser.new_context(
        has_touch=True, is_mobile=True, device_scale_factor=1,
        locale=cfg.lang, viewport=dict(width=844, height=390))
    p = ctx.new_page()
    p.set_default_timeout(15000)
    p.on('pageerror', lambda err: errors.append(str(err)))
    p.on('console', lambda m: errors.append(m.text[:500]) if m.type=='error' else None)
    cdp = ctx.new_cdp_session(p)
    wait = p.wait_for_function

    def shot(name):
        print(name, p.evaluate(
            '()=>[__game.player.mode,__game.winter.count,__game.encounters.count,'
            '__game.encounters.active,[...__game.player.keys]]'), flush=True)
        if cfg.shots:
            cfg.shots.mkdir(parents=True, exist_ok=True)
            p.screenshot(path=str(cfg.shots/(name+'.jpg')), quality=90)

    def pt(selector, u=.5, v=.5):
        elem = p.locator(selector)
        elem.wait_for(state='visible')
        rect = elem.bounding_box()
        return {'x':rect['x']+u*rect['width'], 'y':rect['y']+v*rect['height']}

    def press(key, block=''):
        p.locator(block+' button[data-code="'+key+'"]:visible').tap()

    def stroke(kind, *points):
        cdp.send('Input.dispatchTouchEvent', {'type':'touch'+kind,
                 'touchPoints':[dict(pt,id=i+1) for i,pt in enumerate(points)]})

    def menu(code):
        press('menu')
        press(code, '#pad-menu')

    def counter(shop):
        menu('Digit2')
        wait('!__game.winter.inShop && __game.player.speed<.1')
        stroke('Start', pt('#pad-stick',.5,.09))
        try:
            wait("n=>{const v=document.getElementById('winter-action');"
                 "return !v.hidden&&v.dataset.shop===n}", arg=str(shop))
        finally:
            stroke('End')
        wait('__game.player.speed<.06')
        assert p.evaluate('!__game.player.keys.size')
        shot('counter'+str(shop))

    try:
        p.goto(url, wait_until='domcontentloaded', timeout=120000)
        wait('!!window.__game?.winter', timeout=180000)
        shot('ready')
        p.locator('#overlay-text').tap()
        wait('__game.player.active && !document.querySelector("#pad").hidden')
        shot('start')
        press('Space')
        wait('__game.encounters.count===1')
        wait('__game.player.onGround')
        press('KeyJ')
        wait('__game.encounters.journal')
        press('BracketRight')
        shot('notes')
        press('KeyK')
        wait('!!__game.encounters.tracked')
        press('KeyJ')
        press('KeyK')
        wait('!__game.encounters.tracked && !__game.encounters.journal')
        before = p.evaluate('[__game.player.yaw,__game.player.pos.x,__game.player.pos.z]')
        jog = pt('#pad-stick', .5, .05)
        stroke('Start', jog, {'x':450, 'y':205})
        stroke('Move', jog, {'x':540, 'y':221})
        try:
            wait('b=>{const s=__game.player;return Math.abs(s.yaw-b[0])>.05 && '
                 'Math.hypot(s.pos.x-b[1],s.pos.z-b[2])>1}', arg=before)
        finally:
            stroke('End')
        wait('!__game.player.keys.size')
        press('Escape')
        wait('!__game.player.active')
        shot('pause')
        p.locator('#overlay-text').tap()
        wait('__game.player.active')
        press('menu')
        shot('menu')
        press('Digit1','#pad-menu')
        menu('KeyF')
        wait('__game.nav.searching')
        p.locator('#search-input').fill('MILO')
        p.locator('#search-results li').first.tap()
        wait('__game.player.active && __game.nav.dest?.n==="MILO"')
        wait('document.getElementById("minimap").offsetWidth>0')
        shot('route')
        menu('KeyF')
        p.locator('#clear-route').tap()
        wait('__game.player.active && !__game.nav.dest')
        counter(1)
        press('ArrowRight')
        press('KeyQ')
        wait('__game.winter.count===1')
        counter(4)
        hold = pt('#pad-actions button[data-code=KeyQ]:visible')
        stroke('Start', hold)
        wait('document.querySelector("#winter-action").dataset.ready==="true"')
        stroke('End')
        wait('__game.winter.count===2')
        counter(10)
        for i in range(5):
            wait('document.querySelector("#winter-action").dataset.ready==="true"')
            press('KeyQ')
            p.wait_for_timeout(240)
            if p.evaluate('__game.winter.count===3'):
                break
        wait('__game.winter.count===3')
        menu('Digit6')
        wait('()=>/推动摇杆走近红邮筒|Use the stick to approach/.test(document.querySelector("#trip small").textContent)')
        shot('approach-mailbox')
        stroke('Start', pt('#pad-stick',.5,.09))
        try:
            wait('()=>/按 Q 寄出明信片|Post your card/.test(document.querySelector("#winter-route").innerText)')
        finally:
            stroke('End')
        wait('__game.player.speed<.06')
        shot('mailbox')
        press('KeyQ')
        wait('__game.winter.posted')
        shot('posted')
        wait('!document.body.classList.contains("winter-finale")')
        menu('Digit5')
        shot('roof')
        menu('KeyR')
        wait('__game.player.mode==="sleigh"')
        shot('sleigh')
        press('KeyX')
        wait('__game.xmas.gifts.status().delivered===1')
        menu('KeyR')
        wait('__game.player.mode!=="sleigh"')
        menu('Digit1')
        p.set_viewport_size(dict(width=390,height=844))
        wait('innerWidth===390')
        shot('portrait')
        press('KeyJ')
        shot('portrait-notes')
        press('KeyJ')
        press('menu')
        shot('portrait-menu')
        press('Digit2', '#pad-menu')
        assert p.evaluate('!__game.player.keys.size')
        assert not errors, errors
        print('Touch checks passed.')
    finally:
        if errors:
            print('Console:',errors[:3])
        ctx.close()


if __name__=='__main__':
    cli=ArgumentParser(description=__doc__)
    cli.add_argument('--shots', type=Path)
    cli.add_argument('--url')
    cli.add_argument('--root', type=Path)
    cli.add_argument('--lang', default='zh-CN')
    args=cli.parse_args()
    server=None
    try:
        if not args.url:
            server=Popen([sys.executable,'-u',str(Path(__file__).with_name('local.py')),
                          '--winter','--no-open'] + (['--root',str(args.root)] if args.root else []), stdout=PIPE, text=True)
            args.url=server.stdout.readline().strip().replace('lang=zh','lang='+args.lang[:2])
        with sync_playwright() as pw:
            browser=pw.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
            try:
                run(browser,args.url,args)
            finally:
                browser.close()
    finally:
        if server:
            server.terminate()
            server.wait(timeout=10)

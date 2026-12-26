"""Exercise the actual three entrance URLs, pause, map, flight and search."""
from argparse import ArgumentParser
from contextlib import contextmanager
from pathlib import Path
from subprocess import Popen, PIPE
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
import sys, time

@contextmanager
def site(args):
    if args.url:
        yield args.url
        return
    cmd = [sys.executable,'-u',str(Path(__file__).with_name('local.py')),
           '--root',str(args.root),'--winter','--no-open']
    server = Popen(cmd, stdout=PIPE, text=True)
    try:
        yield server.stdout.readline().strip().split('?')[0]
    finally:
        server.terminate()
        server.wait(timeout=10)

def check(browser, base, route, expected, folder):
    errors=[]
    page=browser.new_page(viewport=dict(width=1280,height=720),locale='zh-CN')
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console',lambda m: errors.append(m.text[:300]) if m.type=='error' else None)
    def wait(expr,timeout=15000):
        page.wait_for_function(expr,timeout=timeout)
    def shot(tag):
        if folder:
            folder.mkdir(parents=True,exist_ok=True)
            page.screenshot(path=str(folder/(expected+'-'+tag+'.jpg')),quality=92)
    t=time.monotonic()
    page.goto(base+route,wait_until='domcontentloaded',timeout=160000)
    wait('!!window.__game||!!document.querySelector("#overlay.failed")',240000)
    assert page.evaluate('!!window.__game'),errors
    page.evaluate("void(window.g=window.__game)")
    assert page.evaluate('document.body.dataset.entry')==expected
    print(expected,'ready',round(time.monotonic()-t,2),flush=True)
    k=page.keyboard
    shot('welcome')
    if expected=='winter':
        k.press('Enter')
    else:
        page.locator('#overlay-text').click()
    wait('g.player.active')
    page.wait_for_timeout(460)
    shot('play')
    assert page.evaluate('g.player.mode')==('fly' if expected=='fly' else 'walk')
    m=page.locator('#minimap')
    visible=m.is_visible()
    k.press('n')
    m.wait_for(state='hidden' if visible else 'visible',timeout=4000)
    k.press('n')
    m.wait_for(state='visible' if visible else 'hidden',timeout=4000)
    k.press('Escape')
    wait('document.body.classList.contains("paused")')
    t=page.evaluate('g.env.uTime.value')
    page.wait_for_timeout(270)
    assert page.evaluate('g.env.uTime.value')==t
    shot('pause')
    k.press('Enter')
    wait('g.player.active')
    k.press('f')
    wait('g.nav.searching')
    field=page.locator('#search-input')
    field.fill('Empire')
    wait('document.querySelector("#search-results b").textContent.includes("Empire State Building")')
    k.press('Enter')
    wait('g.player.active && g.nav.dest?.n==="Empire State Building"')
    wait('document.querySelector("#minimap").offsetWidth>0')
    shot('nav')
    if expected=='winter':
        k.press('5')
        k.press('r')
        wait('g.player.mode==="sleigh" && g.xmas.gifts.status().running')
        k.press('f')
        wait('g.nav.searching')
        read='[g.xmas.gifts.status().left,g.env.uTime.value,...g.player.ride.pos.toArray()]'
        before=page.evaluate(read)
        field.fill('MILO')
        page.wait_for_timeout(610)
        assert page.evaluate(read)==before, 'Flight continued while the text field was open'
        shot('search')
        k.press('Escape')
        wait('!g.nav.searching && g.player.active')
        page.wait_for_timeout(430)
        assert page.evaluate(read)[0]<before[0], 'Timer did not resume'
        skyline=page.evaluate(Path(__file__).with_name('skyline.js').read_text(encoding='utf-8'))
        assert {'chrysler','bankofamerica'} <= {s['name'] for s in skyline['tested']},skyline
        print('Landmark roofs',len(skyline['tested']),'faults',len(skyline['faults']),flush=True)
        assert not skyline['faults'],skyline['faults'][:5]
    assert not page.evaluate('g.renderer.getContext().getError()')
    assert not errors, errors
    page.close()

if __name__=='__main__':
    cli=ArgumentParser(description=__doc__)
    cli.add_argument('--root',type=Path,default=Path('dist'))
    cli.add_argument('--url',help='Root URL with trailing slash, no query string')
    cli.add_argument('--shots',type=Path)
    cli.add_argument('--original',action='store_true')
    args=cli.parse_args()
    routes=[('?original=1','winter')] if args.original else [
        ('','winter'),('?start=xmas&lang=en','xmas'),('?start=fly&lang=zh','fly')]
    with site(args) as base, sync_playwright() as pw:
        assert urlsplit(base).path.endswith('/') and not urlsplit(base).query
        browser=pw.chromium.launch(headless=True,channel='chrome',args=['--mute-audio'])
        try:
            for route,expected in routes:
                check(browser,base,route,expected,args.shots)
                print(expected,'passed',flush=True)
        finally:
            browser.close()

"""Check saving, downloading, navigating, touch input and persistence."""
from controls import ArgumentParser, Path, site, sync_playwright

def run(browser,url,cfg):
    errors=[]
    ctx=browser.new_context(locale='zh-CN',accept_downloads=True,viewport=dict(width=1280,height=720))
    p=ctx.new_page()
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:180]) if m.type=='error' else None)
    def wait(expr,timeout=14000):
        p.wait_for_function(expr,timeout=timeout)
    def shot(name):
        if cfg.shots:
            cfg.shots.mkdir(parents=True,exist_ok=True)
            p.screenshot(path=str(cfg.shots/(name+'.jpg')),quality=91)
    def open_game(params):
        p.goto(url+params,wait_until='domcontentloaded',timeout=150000)
        wait('!!window.__game',230000)
        p.locator('#overlay-text').click()
        wait('__game.player.active && __game.player.onGround')
        p.wait_for_timeout(460)
    def button(name):
        return p.locator('.souvenir [data-action="'+name+'"]')
    try:
        open_game('')
        key=p.keyboard.press
        shot('street')
        key('Space')
        wait('__game.encounters.count>0 && __game.player.onGround')
        key('p')
        wait('__game.album.open && !__game.player.active')
        assert p.locator('.souvenir select').input_value()=='west50'
        assert p.evaluate("""()=>{
          const card=document.querySelector('.souvenir canvas');
          const d=card.getContext('2d').getImageData(card.width/4,card.height/4,card.width/2,card.height/2);
          return d.data.some((v,i)=>i%4!==3 && v>100);
        }""")
        shot('photo')
        button('save').click()
        assert '1 / 63' in button('back').inner_text()
        with p.expect_download(timeout=12000) as download:
            p.locator('.souvenir a').click()
        file=download.value
        assert file.suggested_filename=='Manhattan-west50.jpg'
        assert file.path().read_bytes()[:2]==b'\xff\xd8'
        if cfg.shots:
            file.save_as(cfg.shots/file.suggested_filename)
        button('back').click()
        assert p.locator('.contact-sheet article').count()==63
        assert '57' in p.locator('.collection p').first.inner_text()
        wait('document.querySelector(".contact-sheet img")?.naturalWidth > 0')
        shot('album')
        p.locator('button[data-site="deck"]').click()
        wait('__game.player.active && __game.nav.dest?.id==="deck"')
        key('5')
        wait('!__game.nav.dest && __game.player.onGround')
        key('p')
        wait('__game.album.open')
        assert p.locator('.souvenir select').input_value()=='deck'
        shot('roof-photo')
        button('save').click()
        key('Escape')
        wait('__game.player.active && !__game.album.open')
        print('desktop: postcard, JPEG, 63 locations, roof navigation',flush=True)
        open_game('?lang=en')
        assert p.evaluate('__game.encounters.count>0')
        for width in [1150,1280,1399,1400,1440,1536,1600,1719,1720,1920]:
            p.set_viewport_size(dict(width=width,height=720))
            a=p.locator('#key-strip').bounding_box()
            b=p.locator('#winter-travel').bounding_box()
            assert a and b and a['x']+a['width']<b['x'],(width,a,b)
            if width==1150:
                shot('street-en')
        key('p')
        assert '2 / 63' in button('back').inner_text()
        button('back').click()
        assert p.locator('.contact-sheet img').count()==2
        key('p')
        wait('__game.player.active && !__game.album.open')
        print('other language: photos and journal preserved',flush=True)
        assert not errors,errors
    finally:
        ctx.close()
    ctx=browser.new_context(locale='zh-CN',has_touch=True,is_mobile=True,device_scale_factor=1,viewport=dict(width=844,height=390))
    p=ctx.new_page()
    p.on('pageerror',lambda e:errors.append(str(e)))
    try:
        open_game('')
        p.locator('#pad button[data-code="menu"]').tap()
        p.locator('#pad-menu [data-code="KeyP"]').tap()
        wait('__game.album.open')
        button('save').tap()
        assert '1 / 63' in button('back').inner_text()
        shot('phone')
        p.set_viewport_size(dict(width=390,height=844))
        shot('portrait')
        button('back').tap()
        p.locator('button[data-site="w48"]').tap()
        wait('__game.player.active && __game.nav.dest?.id==="w48"')
        wait('document.querySelector("#s-dest").textContent.includes("48")')
        for name, size in [('phone-route',(390,844)),('wide-route',(844,390))]:
            p.set_viewport_size(dict(width=size[0],height=size[1]))
            p.locator('#row-dest').wait_for(state='visible')
            assert p.locator('#minimap').is_visible()
            shot(name)
        print('touch layout: collection and destination',flush=True)
        assert not errors,errors
    finally:
        ctx.close()
if __name__=='__main__':
    cli=ArgumentParser(description=__doc__)
    cli.add_argument('--url')
    cli.add_argument('--root',type=Path,default=Path('dist'))
    cli.add_argument('--shots',type=Path)
    args=cli.parse_args()
    with site(args) as base,sync_playwright() as pw:
        b=pw.chromium.launch(headless=True,channel='chrome',args=['--mute-audio'])
        try:run(b,base,args)
        finally:b.close()

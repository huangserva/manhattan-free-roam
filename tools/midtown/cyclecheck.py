"""Run the keyboard route and sample the actual moving bicycle geometry."""
from controls import ArgumentParser, Path, site, sync_playwright
import base64
import json


def check(browser, base, args):
    errors, log = [], {}
    page = browser.new_page(viewport=dict(width=1280, height=720), locale='zh-CN')
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text[:1300]) if m.type == 'error' else None)
    if args.shots:
        args.shots.mkdir(parents=True, exist_ok=True)
    page.goto(base, wait_until='domcontentloaded', timeout=150000)
    wait, keys = page.wait_for_function, page.keyboard
    wait('!!window.__game', timeout=180000)
    page.evaluate('void (window.g=__game, window.r=g.player, window.k=r.cycle)')
    keys.press('Enter')
    wait('r.active&&r.onGround')
    # ?start=ride mounts on entry. The walk entrance takes the same
    # first-person view after pressing B.
    if not page.evaluate('r.cycling'):
        keys.press(args.key)
    wait('r.cycling && k.rig?.rider && k.first && !r.thirdPerson', timeout=5000)
    log['firstPerson'] = [page.evaluate('k.first')]

    def change_view(first):
        keys.press('c')
        wait('r.cycling && ' + ('k.first && !r.thirdPerson' if first else '!k.first && r.thirdPerson'),
             timeout=3500)
        log['firstPerson'].append(page.evaluate('k.first'))

    def snap(name, view=''):
        if args.shots:
            # The optional views use the in-game scene and normal post pass.
            # No image scaling or compositing, and restore the chase camera.
            src = page.evaluate("""()=>{
                const v=k.rig,c=g.camera,T=g.THREE;
                const pos=c.position.clone(),rotation=c.quaternion.clone();
                try{
                  """ + view + """
                  g.post.render();
                  return g.renderer.domElement.toDataURL('image/jpeg',.965).split(',')[1];
                }finally{
                  c.position.copy(pos);c.quaternion.copy(rotation);
                  v.pose(k,r,k.wet??g.env.uSnow.value);
                }
            }""")
            (args.shots / (name + '.jpg')).write_bytes(base64.b64decode(src))

    def put(x, z, yaw):
        page.evaluate("""([x,z,yaw])=>{
          r.stopCycle();r.pos.set(x,1.7,z);r.yaw=yaw;r.vel.set(0,0,0);
          r.keys.clear();r.onGround=true;
        }""", [x, z, yaw])
        keys.press(args.key)
        wait('r.cycling', timeout=3500)

    def read():
        return page.evaluate("""()=>({pos:r.pos.toArray(),speed:k.speed,
          distance:k.distance,reason:k.reason,steer:k.steer,lean:k.lean,phase:k.phase})""")

    snap('handlebars')
    change_view(False)
    snap('ride')
    assert not errors, errors
    log['geometry'] = geo = page.evaluate(Path(__file__).with_name('cycle-probes.js').read_text())
    print('Geometry', geo, flush=True)
    assert geo['tyreErrorMm'] < 1.2 and geo['rotorOffAxis'] < 1e-6
    assert max(map(abs, geo['soleToPedalMm'])) < 7
    assert geo['palmCentreToBarMm'] < 34
    keys.press(args.bell)
    wait('k.ring>0', timeout=2000)
    change_view(True)
    snap('handlebars-return')
    assert log['firstPerson'] == [True, False, True]
    change_view(False)
    for name, x, y, z, wet, brake in [
        ('front', .78, 1.34, -1.76, 1, 0), ('side-dry', 1.96, .88, .11, 0, 0),
        ('side-wet', 1.96, .88, .11, 1, 0), ('stop-lamp', -.74, .85, 1.84, 1, 1)
    ]:
        snap(name, f"""c.position.set({x},{y},{z}).applyQuaternion(v.root.quaternion).add(v.root.position);
             c.lookAt(r.pos.x,k.height+.93,r.pos.z);
             v.pose({{...k,brake:{brake}}},r,{wet});""")
    keys.down('w')
    wait('k.distance>1')
    log['accelerating'] = read()
    snap('pedalling', """c.position.set(1.96,1.12,.16).applyQuaternion(v.root.quaternion).add(v.root.position);
                         c.lookAt(r.pos.x,k.height+.93,r.pos.z);""")
    keys.up('w')
    keys.down('Space')
    wait('k.speed===0')
    keys.up('Space')
    keys.press(args.key)
    # Restore the player's old walking view. A Perry St start returns to
    # first-person walking, West 50th St normally returns to third.
    wait('!r.cycling && !k.rig.root.visible && r.thirdPerson === k.previousThird')
    assert page.evaluate('!!r.visibleFigure === (r.thirdPerson && !r.hideNear)')
    # Only the setup positions are fixtures. Approach, collide and back up
    # with real key events across shop glass, a parked sedan and Meshy snow.
    for name, x, z, h, why in [
        ('door',364.75,-347.866,.506,'door'),
        ('sedan',367.35,-347.47,3.651,'car'),
        ('snowman',452,-225.5,0,'blocked')
    ]:
        put(x,z,h)
        keys.down('w')
        wait('k.reason==="'+why+'" && k.speed===0', timeout=4800)
        keys.up('w')
        wait('k.speed===0', timeout=1500)
        log[name] = read()
        snap(name)
        keys.down('s')
        wait('k.speed<-.7', timeout=2200)
        keys.up('s')
    put(-830.2,-1727.4,.5115)
    keys.down('Shift')
    keys.down('w')
    wait('k.speed>10 && r.pos.y>2.15', timeout=5800)
    log['ramp'] = read()
    snap('sprint')
    keys.down('d')
    wait('k.steer>.04 && k.lean>.06', timeout=2600)
    log['turn'] = read()
    snap('turn')
    keys.up('d')
    keys.up('Shift')
    keys.up('w')
    keys.down('Space')
    wait('k.speed===0')
    keys.up('Space')
    log['stopped'] = read()
    keys.press(args.key)
    wait('!r.cycling && !k.rig.root.visible')
    log['bellPeak'] = page.evaluate("""async()=>{
        const ctx=new OfflineAudioContext(1,44100,44100);
        const probe=new g.audio.constructor();
        probe.renderInto(ctx);probe.bikeBell();
        const data=(await ctx.startRendering()).getChannelData(0);
        return data.reduce((max,sample)=>Math.max(max,Math.abs(sample)),0);
    }""")
    assert .0001 < log['bellPeak'] < 1, log['bellPeak']
    crossing = Path(__file__).with_name('cycle-crossing.js').read_text()
    log['crossing'] = page.evaluate('()=>{'+crossing.replace('export function','function')+';return cycleCrossing(g)}')
    for trial in log['crossing']:
        assert trial['minGap']>.25 and trial['resumed'], trial
        assert trial['bikeYielded' if trial['gap']==11 else 'carYielded'], trial
    assert not errors, errors
    assert not page.evaluate('g.renderer.getContext().getError()')
    page.close()
    if args.shots:
        (args.shots/'cycle.json').write_text(json.dumps(log,indent=2))
    print(json.dumps(log),flush=True)


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('--root', type=Path, default=Path('dist'))
    cli.add_argument('--url', help='Game root, including trailing slash')
    cli.add_argument('--shots', type=Path)
    cli.add_argument('--key', default='b')
    cli.add_argument('--bell', default='l')
    opts = cli.parse_args()
    with site(opts) as url, sync_playwright() as pw:
        chrome = pw.chromium.launch(headless=True, channel='chrome', args=['--mute-audio'])
        try:
            check(chrome, url, opts)
        finally:
            chrome.close()

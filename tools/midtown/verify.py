"""Walk continuous winter route, then compare contacts with actual Meshy faces.
Run npm run build first. Requires Python 3.10+, Playwright and Chrome.
"""
from argparse import ArgumentParser
import json
from math import hypot
from pathlib import Path
import subprocess
import sys
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
SEED = 'let seed0=10923;Math.random=()=>((seed0=Math.imul(1664525,seed0)+1013904223|0)>>>0)/4294967296;'

def run(browser, url, cfg):
    issues = []
    page = browser.new_page(viewport={'width': 1280, 'height': 720}, device_scale_factor=1)
    page.on('pageerror', lambda exception: issues.append(str(exception)[:400]))
    page.on('console', lambda c: issues.append(c.text[:250]) if c.type == 'error' or 'GL_INVALID_' in c.text else None)
    page.add_init_script(SEED)
    page.goto(url, wait_until='domcontentloaded', timeout=120000)
    page.wait_for_function('!!window.__game?.winter', timeout=120000)
    page.evaluate('()=>__game.audio.setMuted(true)')
    page.locator('#overlay-text').click()
    page.evaluate('''async ()=>{
      const g=__game;
      g.recorder.playStart({width:1280,height:720,dark:true});
      await g.study.prepare();
      for(const part of [g.study.avenue,g.study.street,g.study.roof]){
        if(part.error||!part.mesh)throw Error(part.error||'missing district');
      }
    }''')
    page.evaluate((ROOT/'stroll.js').read_text(encoding='utf-8'))
    page.keyboard.press('1')
    track = []
    while len(track) < 3200:
        step = page.evaluate('()=>stepWalk(false)')
        if step.get('error'):
            raise RuntimeError(step)
        if step.get('done'):
            break
        r = step['r']
        if step['change']:
            print(r[0], r[1], r[9:], flush=True)
        track.append(r)
    assert step.get('done') and track[-1][-2:] == [3, True], step
    assert all(r[6]=='walk' and not r[7] and not r[8] for r in track)
    strides = [hypot(b[2]-a[2], b[3]-a[3]) for a,b in zip(track,track[1:])]
    assert max(strides)<.30 and 285<sum(strides)<290, (max(strides),sum(strides))
    report = {'frames':len(track),'metres':round(sum(strides),3),'largestStep':round(max(strides),4),
        'firstStampFrames':[next(r[0] for r in track if r[9]==n) for n in range(1,4)],
        'sent':next(r[0] for r in track if r[-1]),'bodyOrCameraHits':sum(bool(r[7] or r[8]) for r in track)}
    print(report,flush=True)
    page.keyboard.press('5')
    page.keyboard.down('w')
    roof = page.evaluate('''()=>{
      const g=__game,s=g.player,f=s.colliders.contacts;
      let body=0,cam=0;
      const start=s.pos.clone();
      for(let i=0;i<160;i++){
        g.recorder.playTick(1/30,null,i<159);
        const {x,y,z}=s.pos,k=g.camera.position;
        if(f.hit(x,z,y-1.686,y+.12,.328))body++;
        if(f.hit(k.x,k.z,k.y-.064,k.y+.064,.06))cam++;
      }
      const {x,y,z}=s.pos;
      const goal=g.xmas.gifts.targets.find(t=>t.group.visible&&Math.abs(t.x-644.26)<.4&&Math.abs(t.z+298.29)<.4);
      const u=goal?.body.material.uniforms;
      const finish=!!(u?.brick?.value?.isTexture&&u.brickN?.value?.isTexture&&u.stone?.value?.isTexture);
      return {travel:start.distanceTo(s.pos),feet:y-1.7,body,cam,speed:s.speed,finish,
        front:f.query(x+.20*Math.sin(s.yaw),z-.20*Math.cos(s.yaw),y-1.68,y+.1,.34)?.name,
        visible:g.study.roof.on};
    }''')
    page.keyboard.up('w')
    print(roof,flush=True)
    assert roof['visible'] and roof['body']==roof['cam']==0 and 189.9<=roof['feet']<191
    assert roof['speed']<.1 and 2<roof['travel']<12 and roof.get('front')=='xmas_chimney_roof.glb' and roof['finish']
    page.keyboard.press('1')
    flows = page.evaluate((ROOT/'passage.js').read_text(encoding='utf-8'),{})
    blocked=[r for r in flows if r['e1']<86.49 or r['contacts'] or r['people']]
    print('passes',len(flows),'blocked or overlapping',blocked,flush=True)
    assert not blocked,blocked
    result = {'walk':report,'roof':roof,'passage':flows,'issues':issues}
    signs=page.evaluate((ROOT/'sign.js').read_text(encoding='utf-8'))
    print('stop sign',signs,flush=True)
    result['signs']=signs
    for case in signs:
        assert case['blockedBy']=='xmas_stop_lp.glb' and case['speed']<.08 and case['n']>23.2,case
        assert case['mail'] and not case['body'] and not case['cam'],case
    if cfg.spokes:
        js = (ROOT/'probes.js').read_text(encoding='utf-8')
        probes = page.evaluate(js[js.index('async ('):], {'angleCount':cfg.spokes,'levels':cfg.layers})
        print({k:v for k,v in probes.items() if k not in ('data','fail')},flush=True)
        assert probes['regular']>=77 and probes['chimneys']==12
        assert not probes['fail'] and not probes['gaps'] and not probes['halfRadiusMisses']
        result['meshes']=probes
    if cfg.more:
        page.keyboard.press('1')
        # Door tests drive both views in and out and try to enter through the glass.
        shops=page.evaluate((ROOT/'shops.js').read_text(encoding='utf-8'))
        result['shops']=shops
        print('shopfronts',shops['n'], 'open shops',shops['doors'], flush=True)
        assert shops['n']==32 and shops['doors']==32
        for run in shops['all']:
            assert not any(run[k] for k in ('hit','camHits','camCar','wall')),run
            if run['pass']:
                assert run['low']<-.65 and run['last']>1,run
            else:
                assert run['low']>-.13,run
        doors=page.evaluate((ROOT/'doors.js').read_text(encoding='utf-8'))
        result['openDoors']=doors
        print('walks to the counter and back',len(doors['routes']), 'failures',len(doors['failures']),flush=True)
        assert doors['sites']==doors['doors']==32 and doors['missions']==3
        assert len(doors['routes'])==64 and doors['cityMeshes']>0 and doors['rays']==288
        assert doors['sightLines']==2304 and doors['streetChecks']>0 and doors['sideRays']==192
        assert not doors['failures'],doors['failures']
        page.keyboard.press('4')
        motion=page.evaluate((ROOT/'motion.js').read_text(encoding='utf-8'))
        result['motion']=motion
        assert not motion['uncontactable']
        assert all(a['hits']==0 and a['cam']==0 for a in motion['tests']),motion['tests']
        assert all(not a['hits'] and not a['start'] for a in motion['drive'])
        assert all((a['impact']>0)==(a['name']!='arch') for a in motion['drive'])
        print('passages',len(motion['tests']),'vehicle trials',len(motion['drive']),flush=True)
        script=(ROOT/'visibility.js').read_text(encoding='utf-8')
        frames=page.evaluate(script[script.index('async ('):])
        print('pedestrians',frames,flush=True)
        for row in frames:
            assert row['visible'] and row['changed']>row['noise']+300,row
        result['visibility']=frames
        page.keyboard.press('1')
        trials=page.evaluate((ROOT/'crowd.js').read_text(encoding='utf-8'))
        result['sidewalk']=trials
        print('walk across the block',len(trials['passes']),trials['samples'],flush=True)
        assert len(trials['passes'])==12
        for trial in trials['passes']:
            assert trial['success'],trial
        intersection=page.evaluate((ROOT/'ped-signal.js').read_text(encoding='utf-8'))
        result['intersection']=intersection
        print('traffic light trials',[(r['rate'],r['arrivals'],r['latest']) for r in intersection['stats']],flush=True)
        assert intersection['errors']==0,intersection['issues']
        script=(ROOT/'flow.js').read_text(encoding='utf-8')
        flow=page.evaluate(script[script.index('({seconds='):],{})
        result['flow']=flow
        print('sidewalk activity',flow['samples'],flow['planter'],flow['fails'][:4],flush=True)
        assert len(flow['records'])==26 and not flow['fails'],flow['fails']
        assert not flow['overlaps'] and not flow['touches'] and not flow['unplaced']
        assert len(flow['planter']['headOn'])==2 and flow['planter']['name']=='pairedPlanter'
        assert not flow['planter']['obstructed'],flow['planter']
        script=(ROOT/'plates.js').read_text(encoding='utf-8')
        plates=page.evaluate(script[script.index('()=>{'):])
        result['plates']=plates
        print('plates',len(plates['cars']),plates['cover'],plates['errors'],flush=True)
        assert len(plates['cars'])==10 and plates['cover']==450 and not plates['errors'],plates
        script=(ROOT/'paving-check.js').read_text(encoding='utf-8')
        paving=page.evaluate(script[script.index('async ()=>'):])
        result['paving']=paving
        print('paving',len(paving['rows']),paving['maxMean'],paving['worst'],paving['control'],paving['errors'],flush=True)
        assert len(paving['rows'])==68 and not paving['errors'],paving['errors']
        assert paving['maxMean']<1 and paving['worst']<.02*paving['total'] and paving['control']>.15*paving['total'],paving
        script=(ROOT/'turnaround.js').read_text(encoding='utf-8')
        turns=page.evaluate(script[script.index('({rates'):],{})
        result['turns']=turns
        print('hotel turns',len(turns['runs']),turns['errors'],flush=True)
        assert len(turns['runs'])==12 and not turns['errors'],turns['errors']
    assert not issues,issues
    return result

def main():
    cli=ArgumentParser(description=__doc__)
    cli.add_argument('--spokes',type=int,default=12,help='angular samples; 0 skips expensive ray checks')
    cli.add_argument('--layers',type=int,default=6)
    cli.add_argument('--more',action='store_true',help='run storefront, flight and vehicle checks too')
    cli.add_argument('--out',type=Path)
    cfg=cli.parse_args()
    if cfg.layers<2 or cfg.spokes<0:
        cli.error('use at least two layers and nonnegative spoke count')
    server=subprocess.Popen([sys.executable, '-u', str(ROOT/'local.py'), '--winter', '--no-open'],
                            stdout=subprocess.PIPE,text=True)
    try:
        url=server.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:'),url
        with sync_playwright() as pw:
            browser=pw.chromium.launch(channel='chrome',headless=True,
                args=['--mute-audio','--disable-background-timer-throttling','--enable-unsafe-swiftshader'])
            try:
                result=run(browser,url,cfg)
            finally:
                browser.close()
        if cfg.out:
            cfg.out.write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    finally:
        server.terminate()
        server.wait(timeout=10)

if __name__=='__main__':
    main()

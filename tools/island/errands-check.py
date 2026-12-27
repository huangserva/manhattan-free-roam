"""Exercise actual map buttons, walking controls, counter keys, and persistence.
   Run from the project root with Chrome, Python Playwright and Node.js.
   python3 tools/island/errands-check.py --jobs village --screens --resume --reload
   python3 tools/island/errands-check.py --jobs 01-03 --touch
   python3 tools/island/errands-check.py --jobs mile --travel edge --screens
   Supply --url for another build and --out for a separate artifact directory.
   Map travel uses the ordinary UI button for shop two. Edge travel uses a
   bike, alternating with walking if a rider is blocked by road traffic.
   No game positions or rewards are set programmatically.
   The paired JS file only reads state, including the game's exposed __game.
"""
import argparse,json,subprocess,time
from pathlib import Path
from contextlib import contextmanager,nullcontext
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent
PROBE=(ROOT/'errands-check.js').read_text()
args=argparse.ArgumentParser()
args.add_argument('--jobs',nargs='+',default=['village'])
args.add_argument('--url',default='http://127.0.0.1:5299/?lang=zh')
args.add_argument('--channel',choices=['chrome','chromium'],default='chrome')
args.add_argument('--out',type=Path,default=ROOT.parent.parent/'renders'/'errands'/time.strftime('%Y%m%d-%H%M%S'))
args.add_argument('--touch',action='store_true')
args.add_argument('--trace-taps',action='store_true',help='record pointer targets for touch diagnostics')
args.add_argument('--size')
args.add_argument('--screens',action='store_true')
args.add_argument('--reload',action='store_true',help='re-open after completing the last errand')
args.add_argument('--resume',action='store_true',help='re-open between the two shops of the first errand')
args.add_argument('--cancel',action='store_true')
args.add_argument('--replay',action='store_true',help='solve a second round at each of the first two counters')
args.add_argument('--approach',action='store_true',help='walk out and recheck guidance on the final pavement of mile')
args.add_argument('--strict-guide',action='store_true',help='require separate directions and remaining distance')
args.add_argument('--strict-awards',action='store_true',help='a replay should preserve the first stop and delivery messages')
args.add_argument('--strict-ui',action='store_true',help='fail if checked controls overflow')
args.add_argument('--detour',action='store_true',help='switch off guidance and take a bike across town during the first commission')
args.add_argument('--switch',action='store_true',help='test switching and explicitly leaving errands')
args.add_argument('--brisk',action='store_true',help='use the sprint modifier when entering and leaving on foot')
args.add_argument('--retry',action='store_true',help='abandon an unsolved counter, then open again')
args.add_argument('--travel',choices=['map','street','bike','flight','edge'],default='map')
opt=args.parse_args()
began=time.monotonic()
def age():return round(time.monotonic()-began,2)
def log(*a): print(age(),*a,flush=True)
opt.out.mkdir(parents=True,exist_ok=True)
doc={'url':opt.url,'travel':opt.travel,'touch':opt.touch,'records':[],'errors':[],'layout':[],'completed':[]}
def save(): (opt.out/'results.json').write_text(json.dumps(doc,ensure_ascii=False,indent=1))
def probe(kind='state'): return page.evaluate(PROBE,dict(kind=kind,job=job,leg=leg))
def snap(tag,screen=False):
    s=probe()
    s.update(tag=tag,id=job,leg=leg,seconds=age())
    doc['records'].append(s)
    if screen and opt.screens: shot(tag)
    return s
def shot(tag):
    page.screenshot(path=opt.out/(job+'-'+tag+'.jpg'),quality=87,timeout=8500)
def must(ok,msg):
    if not ok: raise AssertionError(msg)
def wait(expr,arg=None,ms=6000):
    return page.wait_for_function('arg=>{const {island,rooms,player,nav}=window.__game;const b=island.book;return '+expr+'}',arg=arg,timeout=ms)
def loc(q): return page.locator(q)
def hit(b): b.tap() if opt.touch else b.click()
def options():
    return loc('.mh-quick button').all_text_contents()
def choose(*values):
    buttons=options()
    for i,key in enumerate(buttons):
        if key.strip() in values:hit(loc('.mh-quick button').nth(i));break
    else:raise AssertionError((values,buttons))
    wait('player.active && !island.modal')
def boot(again=False):
    if again: page.reload(wait_until='domcontentloaded')
    else:page.goto(opt.url,wait_until='domcontentloaded')
    page.wait_for_function('()=>!!window.__game?.island?.atlas || !!document.querySelector("#overlay.failed")',timeout=54000)
    if not page.evaluate('!!window.__game'):raise RuntimeError(loc('#overlay').inner_text())
    catalog=probe('catalog')
    if 'catalog' in doc:
        before=doc['catalog']
        if before['bundle']!=catalog['bundle']:
            doc.setdefault('reloadedBundles',[]).append(catalog['bundle'])
        must({**before,'bundle':catalog['bundle']}==catalog,'Street catalog changed during reload')
    else:doc['catalog']=catalog
    log('loaded' if not again else 'reopened',catalog['bundle'],catalog['shops'],len(catalog['jobs']))
    if opt.touch:hit(loc('#overlay-text'))
    else:page.keyboard.press('Enter')
    wait('player.active && !island.modal')
    return catalog
def open_guide():
    if opt.touch:hit(loc('#pad-head [data-code=KeyI]'))
    else:page.keyboard.press('i')
    wait('island.atlas.active')
def close_guide():
    hit(loc('.mh-close'))
    wait('player.active && !island.modal')
def check_menu(tag,screen=False):
    m=probe('menu')
    if m['crop']:doc['layout'].append([job,tag,m['crop']])
    if screen and opt.screens:shot(tag)
    return m
def menu_jobs():
    if not loc('#island-map[data-view=jobs]').count():hit(loc('button[data-view=jobs]'))
    page.wait_for_function("()=>document.querySelectorAll('#island-map .mh-place').length===36")
    return check_menu('jobs')
def select_job(row):
    m=menu_jobs()
    must(set(m['ids'])==set(jobs),'map list does not match commissions')
    b=loc('.mh-results .mh-place').nth(m['ids'].index(row['id']))
    hit(b)
    m=check_menu('01-offer',True)
    must(m['current']==row['id'] and m['title'].casefold() in (row['zh'].casefold(),row['n'].casefold()) and
         all(row[k]['name'].casefold() in m['details'].casefold() for k in ('from','to')),m)
def assert_stage(row,s,step):
    if step==2:
        must(s['done'] and not s['task'] and not s['target'] and not s['route'],('finish',s))
    else:
        k=('from','to')[step]
        must(s['task']==row['id'] and s['stage']==step and s['target']==row[k]['id'],('target',step,s))
    must(s['saved'],'Storage write failed')
def orders(catalog):
    source="""import {route,play} from './tools/midtown/trades-route.mjs';
         import {createRound} from './src/trades/game.js';
         import {readFileSync} from 'node:fs';
         const out={};
         for (const {from,to} of JSON.parse(readFileSync(0,'utf8'))) for(const order of [from,to]){
           out[order.id]=[0,1].map(round=>{
             const g=createRound(order,round),actions=route(g);
             for(const move of actions)play(g,move);
             if(!g.won)throw Error(order.name);
             return actions;
           });
         } console.log(JSON.stringify(out));"""
    rows=catalog['jobs']
    must(len({r['id'] for r in rows})==len(rows)==36,'36 districts required')
    for r in rows:
        a,b=r['from'],r['to']
        must(a['live'] and b['live'] and a['id']!=b['id'] and a['district']==b['district']==r['id']
             and r['gap']>=104.99 and all(r[t] for t in ('zh','n','detail','blurb')),r)
    return json.loads(subprocess.check_output(['node','--input-type=module','-e',source],
        cwd=ROOT.parent.parent,input=json.dumps(rows).encode()))
@contextmanager
def held(key):
    if opt.touch and key in ('w','s'):
        box=loc('#pad-stick').bounding_box()
        x,y=box['x']+box['width']/2,box['y']+box['height']/2
        def contact(t,dy=None):
            points=[] if dy is None else [dict(id=1,x=x,y=y+dy*box['height'])]
            cdp.send('Input.dispatchTouchEvent',dict(type=t,touchPoints=points))
        contact('touchStart',0)
        contact('touchMove',-.39 if key=='w' else .39)
        try: yield
        finally:contact('touchEnd')
    else:
        page.keyboard.down(key)
        try:yield
        finally:page.keyboard.up(key)
def pace():
    return held('Shift') if opt.brisk and not opt.touch else nullcontext()
def walk_to(shop):
    with pace(),held('w'): wait('rooms.desk?.id===arg',shop['id'],5800)
    s=snap(leg+'-desk',True)
    must(s['desk']==s['shop']==shop['id'] and s['visited'],('walk in',s))
def walk_out(shop):
    with pace(),held('s'): wait('!rooms.inside && b.sites.get(arg).d(player.pos.x,player.pos.z)>2.18',shop['id'],6200)
    wait('player.speed<.45')
    return snap(leg+'-outside',True)
def open_trade(shop):
    if opt.touch:hit(loc('#pad-actions [data-code=KeyQ]:visible').first)
    else:page.keyboard.press('q')
    wait('island.trades.active && !player.active')
    dialog=loc('dialog.market-trade[open]')
    must(dialog.get_attribute('data-kind')==shop['kind'] and dialog.locator('small').text_content()==shop['name'],shop)
def puzzle(row,shop,retry=False,replay=False):
    open_trade(shop)
    if retry:
        before=probe('ledger')
        if opt.touch:hit(loc('.market-trade [data-leave]'))
        else:page.keyboard.press('Escape')
        wait('player.active && !island.trades.active')
        after=probe('ledger')
        must(all(before[k]==after[k] for k in ('task','target','done','stage','wins')),'quit issued a reward')
        open_trade(shop)
    if opt.screens:
        page.wait_for_timeout(246)
        shot(leg+'-order')
    solve(row,shop,0)
    if replay:
        first=probe('ledger')
        hit(loc('.trade-controls button').nth(1))
        wait('!!document.querySelector(".market-trade[open]:not(.trade-complete)")')
        solve(row,shop,1)
        again=probe('ledger')
        must(all(first[k]==again[k] for k in ('task','target','stage','done','wins','visits')),('duplicate credit',first,again))
    hit(loc('.trade-controls button').first)
    wait('player.active && !island.trades.active')
    s=snap(leg+'-award')
    if opt.strict_awards:
        if leg=='from':
            must(row['to']['name'] in s['toast'] and ('第一站完成' in s['toast'] or 'First stop complete' in s['toast']),s)
        else:must(('委托完成' in s['toast'] or 'Delivered' in s['toast']) and (row['zh'] in s['toast'] or row['n'] in s['toast']),s)
    assert_stage(row,s,1 if leg=='from' else 2)
    return s
def solve(row,shop,round_index):
    for move in paths[shop['id']][round_index]:
        if isinstance(move,str):
            if move=='appear':wait('/轮到你了|Your turn/.test(document.querySelector(".trade-feedback").textContent)',ms=11000)
            elif move.startswith('oven'):wait("""!!document.querySelector('.trade-cue[data-index="'+arg+'"]')""",move[-1],11500)
            else:wait('!!document.querySelector(".trade-controls button.trade-cue")')
            continue
        kind=shop['kind']
        if opt.touch:hit(loc('.trade-controls button').nth(move))
        elif kind in ('diner','bikes') or kind=='photo' and move<2:
            page.keyboard.press(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'][move])
        elif kind=='cafe':page.keyboard.press('q')
        else:page.keyboard.press(str(move+1))
    s=snap(leg+('-won' if not round_index else '-replayed'),True)
    must(s['won'] and s['stamp'] and s['puzzle'] and s['visited'],('missing reward',s))
    assert_stage(row,s,1 if leg=='from' else 2)
def route_menu(row):
    open_guide()
    m=check_menu('02-next',True)
    must(m['tab']=='jobs' and m['current']==job and row['to']['name'] in m['details'],m)
    choose('前往门口','Go to door')
def checkpoint(phase):
    before=probe('ledger')
    boot(True)
    after=probe('ledger')
    doc[phase]=dict(before=before,after=after)
    must(all(before[k]==after[k] for k in ('task','target','stage','done','wins','visits')),('lost on reload',before,after))
    log(phase,len(after['done']),len(after['wins']),after['stage'],after['task'])
def run(row,index):
    global job,leg
    job,leg=row['id'],'from'
    log('begin',job,row['from']['kind'],row['to']['kind'])
    before=probe('ledger')
    open_guide()
    select_job(row)
    choose('从第一家店开始','Start at door')
    s=snap('start',True)
    assert_stage(row,s,0)
    must(s['gap']<.25 and not s['shop'] and not s['ride'] and s['mode']=='walk',s)
    walk_to(row['from'])
    puzzle(row,row['from'],opt.retry and not index,opt.replay and not index)
    s=walk_out(row['from'])
    assert_stage(row,s,1)
    must(s['route']==row['to']['id'] and s['points']>=4,('navigation',s))
    if opt.strict_guide:
        must(('距终点' in s['guide'] or 'To destination' in s['guide']) and
             len(s['guide'].splitlines())>2,('missing turn or destination distance',s))
    log('first',job,s['route'],s['legs'])
    if opt.resume and not index:checkpoint('resume')
    leg='to'
    if opt.detour and not index:detour(row)
    if opt.travel=='map':route_menu(row)
    else:across(row)
    if opt.approach and not index:approach(row)
    s=snap('arrival',True)
    assert_stage(row,s,1)
    must(s['gap']<1.3 and not s['shop'] and not s['ride'] and s['mode']=='walk',s)
    walk_to(row['to'])
    puzzle(row,row['to'],False,opt.replay and not index)
    s=walk_out(row['to'])
    assert_stage(row,s,2)
    after=probe('ledger')
    must(set(after['wins'])==set(before['wins'])|{row[k]['id'] for k in ['from','to']},'unexpected stamps')
    must(set(after['done'])==set(before['done'])|{job},'unexpected reward')
    doc['completed'].append(job)
    save()
    log('delivered',job,len(after['wins']),len(after['done']))
def select(spec):
    result=[]
    for item in spec:
        if '-' in item:
            start,end=map(int,item.split('-'))
            must(1<=start<=end<=len(jobs),('invalid range',item))
            result+=list(jobs)[start-1:end]
        elif item.isdigit():
            must(1<=int(item)<=len(jobs),('invalid number',item))
            result.append(list(jobs)[int(item)-1])
        else:
            must(item in jobs,('invalid id',item))
            result.append(item)
    must(result,'no jobs selected')
    return result
def correction(axis,goal,tolerance=.25):
    """Take actual small steps on the pavement in the shop's reference frame."""
    for attempt in range(5):
        pos=probe('pos')
        delta=goal-pos[axis]
        if abs(delta)<=tolerance:return
        sign=1 if delta>0 else -1
        key=('d' if sign>0 else 'a') if axis=='u' else ('s' if sign>0 else 'w')
        with held(key):
            wait(f'(arg.goal-b.target.{axis}(player.pos.x,player.pos.z))*arg.sign<.31',dict(goal=goal,sign=sign),4000)
        wait('player.speed<.4')
    must(abs(probe('pos')[axis]-goal)<.55,('foot alignment',probe('pos')))
def across(row):
    # Two doors on the same side of one continuous street. Pure player
    # controls throughout. Ground traffic is left active and may obstruct.
    must(job in ('kitchen','mile') and not opt.touch and not opt.resume,'use --jobs kitchen or mile for continuous travel')
    pos=snap('02-route')
    must(abs(pos['face'])<.02 and pos['gap']>300,pos)
    sign=1 if pos['u']<0 else -1
    if opt.travel=='edge':
        edge_ride(row,sign)
    elif opt.travel=='bike':
        bicycle(row,sign)
    elif opt.travel=='flight':
        page.keyboard.press('v')
        wait('player.mode==="fly"')
        with held('Space'):wait('player.pos.y>6.8')
        fly_to(sign)
    else:
        with held('Shift'),held('d' if sign>0 else 'a'):
            previous=pos
            for i in range(130):
                page.wait_for_timeout(550)
                live=probe('pos')
                doc.setdefault('trip',[]).append([age(),live])
                if abs(live['u'])<8:break
                if i%12==0:log('on foot',live['u'],live['d'])
                if abs(live['u']-previous['u'])<.5:
                    page.keyboard.press('Space')
                if i==20 and opt.screens:shot('03-street')
                previous=live
        wait('player.speed<.5')
    near=snap('04-second-street',True)
    must(abs(near['face'])<.12 and abs(near['u'])<20 and not near['ride'],('misaligned',near))
    correction('u',0)
    correction('d',2.72)
    correction('u',0)
def on_foot_view(relative_yaw):
    """Drag to face the requested heading while off the bike."""
    import math
    w,h=page.viewport_size['width'],page.viewport_size['height']
    for _ in range(8):
        angle=relative_yaw+probe('pos')['face']
        dyaw=math.atan2(math.sin(angle),math.cos(angle))
        if abs(dyaw)<.015:return
        pixels=round(max(-.55*w,min(.55*w,dyaw/.0022)))
        if page.evaluate('!!document.pointerLockElement'):
            page.mouse.move(w*.5,h*.5)
            dyaw=relative_yaw+probe('pos')['face']
            pixels=round(max(-.4*w,min(.4*w,math.atan2(math.sin(dyaw),math.cos(dyaw))/.0022)))
            page.mouse.move(w*.5+pixels,h*.5)
        else:
            x=w*.5-pixels*.5
            page.mouse.move(x,h*.51)
            page.mouse.down()
            try:page.mouse.move(x+pixels,h*.51,steps=6)
            finally:page.mouse.up()
    must(abs(probe('pos')['face']+relative_yaw)<.045,('cannot align view',probe('pos')))
def approach(row):
    """Recreate the last metres on Madison Avenue using walking and bike controls."""
    import math
    must(row['id']=='mile' and not opt.touch and opt.travel=='map','--approach needs --jobs mile and desktop map mode')
    # Starting at the real second doorway after selecting Go to door, step
    # along the same pavement. Set directions from the atlas and face the
    # entrance before mounting. Never set the player's coordinates.
    for gap in [12.06,6.33]:
        correction('u',gap)
        correction('d',2.12)
        on_foot_view(-math.pi/2)
        open_guide()
        choose('导航过去','Directions')
        wait('nav.dest?.key===b.target?.id && nav.route?.legs?.length')
        page.keyboard.press('b')
        wait('player.cycling')
        page.wait_for_timeout(470)
        s=snap('last-'+str(round(gap)),True)
        assert_stage(row,s,1)
        log('last metres',s['gap'],s['guide'].replace('\\n',' '))
        must(abs(s['gap']-gap)<.72 and abs(s['face']-math.pi/2)<.33,('approach missed',s))
        if opt.strict_guide:
            must('↶' not in s['guide'] and '掉头' not in s['guide'] and 'Turn around' not in s['guide'],s)
            must(('下车' in s['guide'] or 'Dismount' in s['guide']) and str(round(s['gap']))+' m' in s['guide'],s)
        if gap<7:
            with held('w'):
                wait('Math.hypot(player.pos.x-b.target.spawn.x,player.pos.z-b.target.spawn.z)<3.52',ms=4200)
            with held('Space'):wait('player.speed<.05')
            s=snap('crossed-on-bike',True)
            assert_stage(row,s,1)
            must(s['ride'] and s['gap']<3.7 and not s['done'] and not s['stamp'] and not s['shop'],s)
        page.keyboard.press('b')
        wait('!player.cycling')
        on_foot_view(0)
        if gap<7:
            s=snap('before-entry',True)
            assert_stage(row,s,1)
            must(not s['ride'] and not s['done'] and not s['stamp'] and not s['shop'],s)
    correction('u',0)
    correction('d',2.72)
def edge_ride(row,sign):
    """On foot by shop windows, brake and walk past any road obstruction."""
    import math
    start=age()
    legs=0
    distance=0
    lanes=(1.77,2.41,1.92,2.28)
    while age()-start<96:
        state=probe('pos')
        if abs(state['u'])<15:break
        on_foot_view(0)
        # Clear the foot traffic at the front door.
        if not legs:correction('u',state['u']+sign*6.5)
        else:
            with held('Shift'),held('d' if sign>0 else 'a'):
                page.wait_for_timeout(960)
            wait('player.speed<.5')
        offset=lanes[legs%len(lanes)]
        correction('d',offset)
        on_foot_view(sign*math.pi*.5)
        wait('player.onGround&&player.speed<.5')
        page.keyboard.press('b')
        page.wait_for_timeout(245)
        ride=probe('pos')
        legs+=1
        if not ride['ride']:continue
        snap('03-mounted-'+str(legs),legs==1)
        try:
            steering=None
            moving=age()
            bell=False
            with held('w'):
                try:
                    while age()-start<96:
                        v=probe('pos')
                        must(v['ride'] and v['active'],('lost bike',v))
                        if opt.screens and 7<v['gap']<16.4 and not doc.get('lastDoor'):
                            doc['lastDoor']=True
                            snap('03-door-guide',True)
                        if v['speed']>.4:moving=age()
                        if age()-moving>.65 and not bell:
                            page.keyboard.press('l')
                            bell=True
                        if age()-moving>1.72 or abs(v['u'])<v['speed']**2/24+3.55:break
                        aim=sign*(math.pi/2+math.atan((offset-v['d'])/7.5))
                        err=math.atan2(math.sin(aim+v['face']),math.cos(aim+v['face']))
                        desired='d' if err>.021 else 'a' if err<-.021 else None
                        if steering!=desired:
                            if steering:page.keyboard.up(steering)
                            if desired:page.keyboard.down(desired)
                            steering=desired
                        if age()-doc.get('lastSample',0)>.52:
                            doc.setdefault('trip',[]).append([age(),v])
                            doc['lastSample']=age()
                            if len(doc['trip'])%12==1:log('pedal',legs,v['u'],v['d'],v['why'])
                            if len(doc['trip'])==12 and opt.screens:shot('03-pedals')
                        page.wait_for_timeout(60)
                finally:
                    if steering:page.keyboard.up(steering)
            with held('Space'):wait('player.speed<.04')
            stopped=snap('03-brake-'+str(legs))
            distance+=stopped['bike']-ride['bike']
            log('ride',legs,round(distance,1),stopped['u'],stopped['why'])
        finally:
            if probe('pos')['ride']:page.keyboard.press('b')
            wait('!player.cycling')
            on_foot_view(0)
    must(distance>30,('insufficient travel',distance))
    doc['bikeMetres']=round(distance,1)
    doc['rideAttempts']=legs
    doc['rides']=sum(q['id']==job and q['tag'].startswith('03-mounted-') for q in doc['records'])
    if abs(probe('pos')['u'])<15:correction('u',0)
def bicycle(row,sign):
    import math
    def wrap(t):return math.atan2(math.sin(t),math.cos(t))
    def pivot(target):
        for _ in range(5):
            state=probe('pos')
            delta=wrap(target+state['face'])
            if abs(delta)<.054:return
            direction=1 if delta>0 else -1
            # Pivot at a stop with the game's A and D keys.
            with held('d' if direction>0 else 'a'):
                wait('Math.atan2(Math.sin(arg.a-player.yaw),Math.cos(arg.a-player.yaw))*arg.b<.038',
                    dict(a=row['to']['spawn']['yaw']+target,b=direction),3400)
        must(abs(wrap(target+probe('pos')['face']))<.12,'could not turn to face the street')
    def lane(u):
        # Position of the centreline relative to the second shop's door.
        return (7.04+max(0,min(1,(u+244)/68))*1.52+max(0,(u+176)/176)*1.1
                if job=='kitchen' else 12.42+min(1,u/120)*.92)
    initial=probe('pos')
    with held('s'):
        page.keyboard.press('Space')
        wait('b.target.d(player.pos.x,player.pos.z)>arg',lane(initial['u'])-.43,5400)
    wait('player.onGround&&player.speed<.45')
    page.keyboard.press('b')
    wait('player.cycling')
    pivot(sign*math.pi/2)
    page.wait_for_timeout(290)
    snap('03-mounted',True)
    start=age()
    last=age()
    turn=None
    with held('Shift'),held('w'):
        try:
            while age()-start<60:
                v=probe('pos')
                must(v['ride'] and v['active'],('lost bike',v))
                if v['speed']>.4:last=age()
                if .62<age()-last<.79:page.keyboard.press('l')
                must(age()-last<6.7,('blocked',v))
                u=v['u']
                expected=sign*(math.pi/2+math.atan((lane(u)-v['d'])/13))
                err=wrap(expected+v['face'])
                band=.053
                desired='d' if err>band else 'a' if err< -band else None
                if turn!=desired:
                    if turn:page.keyboard.up(turn)
                    if desired:page.keyboard.down(desired)
                    turn=desired
                if age()-doc.get('lastSample',0)>.58:
                    doc.setdefault('trip',[]).append([age(),v])
                    doc['lastSample']=age()
                    if len(doc['trip'])%10==1:log('cycle',u,v['d'],v['why'])
                    if len(doc['trip'])==12 and opt.screens:shot('03-pedals')
                if abs(u)<v['speed']**2/24+1.55:break
                page.wait_for_timeout(53)
        finally:
            if turn:page.keyboard.up(turn)
    with held('Space'):wait('player.speed<.02')
    pivot(0)
    page.keyboard.press('b')
    wait('!player.cycling')
    snap('03-parked',True)
    correction('u',0)
    with held('w'):
        page.keyboard.press('Space')
        wait('b.target.d(player.pos.x,player.pos.z)<3.23',ms=4500)
    wait('player.onGround&&player.speed<.45')
def fly_to(sign):
    # In-game V free flight with ordinary collisions. Toggling V again
    # stops horizontal movement. Poll real position and land beside the door.
    with held('d' if sign>0 else 'a'):
        wait('b.target.u(player.pos.x,player.pos.z)*arg > -295',sign,5500)
        snap('03-in-flight',True)
        wait('b.target.u(player.pos.x,player.pos.z)*arg > -136',sign,10000)
        snap('03-near')
        wait('b.target.u(player.pos.x,player.pos.z)*arg > -4.2',sign,7600)
        page.keyboard.press('v')
    wait('player.mode==="walk" && player.onGround',ms=6000)
def cancellation():
    global job,leg
    row=jobs[job]
    before=probe('ledger')
    open_guide()
    select_job(row)
    choose('自行前往','Start nearby')
    leg='from'
    s=snap('cancel-start')
    assert_stage(row,s,0)
    must(s['route']==row['from']['id'],s)
    open_guide()
    choose('放下委托','Leave errand')
    s=snap('cancel-end')
    must(not s['task'] and not s['target'] and not s['route'],s)
    after=probe('ledger')
    must(before['wins']==after['wins'] and before['done']==after['done'],'cancel changed completed work')
def detour(row):
    # Leave the current navigation route, choose a new neighbourhood for
    # a bike ride, then resume the same second shop. No debug actions.
    open_guide()
    hit(loc('.mh-footer .mh-stop'))
    s=snap('detour-route-off')
    assert_stage(row,s,1)
    must(not s['route'],s)
    hit(loc('button[data-view=areas]'))
    ids=probe('menu')['ids']
    where='village' if row['id']!='village' else 'wall'
    hit(loc('.mh-results .mh-place').nth(ids.index(where)))
    choose('从这里骑行','Ride here')
    wait('player.cycling && b.stage===1 && nav.dest?.key===b.target?.id')
    s=snap('detour-away',True)
    assert_stage(row,s,1)
    must(s['gap']>80 and s['ride'],s)
    open_guide()
    m=check_menu('detour-guide',True)
    must(m['current']==row['id'] and m['tab']=='jobs',m)
    choose('导航过去','Directions')
    wait('player.cycling && b.stage===1 && nav.dest?.key===b.target?.id')
    s=snap('detour-directed')
    assert_stage(row,s,1)
def switch_job():
    global job,leg
    before=probe('ledger')
    key=job
    open_guide()
    select_job(jobs[key])
    choose('自行前往','Start nearby')
    assert_stage(jobs[key],snap('switch-start'),0)
    open_guide()
    other=next(j for j in jobs if j!=key)
    select_job(jobs[other])
    choose('切换委托并出发','Switch errand')
    job,leg=other,'from'
    s=snap('switch-arrived')
    assert_stage(jobs[other],s,0)
    must(s['gap']<.1,s)
    open_guide()
    choose('放下委托','Leave errand')
    s=snap('switch-off')
    must(not s['task'] and not s['target'] and not s['route'],s)
    after=probe('ledger')
    must(set(before['done'])==set(after['done']) and set(before['wins'])==set(after['wins']),'changed past awards')
    job=key
def exercise():
    global jobs,paths,job,leg
    job,leg='','from'
    catalog=boot()
    paths=orders(catalog)
    jobs={row['id']:row for row in catalog['jobs']}
    must(len(paths)==72,'72 unique counters expected')
    pick=select(opt.jobs)
    doc['selected']=pick
    doc['solutionMoves']=[sum(isinstance(action,int) for step in paths.values() for action in step[round_index]) for round_index in range(2)]
    save()
    for i,id in enumerate(pick):run(jobs[id],i)
    if opt.cancel:cancellation()
    if opt.switch:switch_job()
    if opt.reload:checkpoint('restart')
    open_guide()
    menu=menu_jobs()
    if opt.screens:shot('complete')
    must(set(menu['finished'])==set(doc['completed']),('ledger display',menu))
    doc['end']=probe('ledger')
    must(len(doc['end']['wins'])==len(set(doc['completed']))*2,doc['end'])
    close_guide()
    log('checks',len(jobs),len(paths),len(doc['completed']),'errors',len(doc['errors']),'layout',doc['layout'][:1])
def trace_taps():
    """Read targets in capture phase to detect a touch carried into a dialog."""
    doc['events']=[]
    def receive(msg):
        if msg.text.startswith('tap-target '):
            doc['events'].append(json.loads(msg.text[len('tap-target '):]))
    page.on('console',receive)
    page.add_init_script("""(()=>{
      for(const type of ['pointerdown','pointerup','pointercancel','click'])
        document.addEventListener(type, e=>{
          const b=e.target.closest?.('button');
          if(!b) return;
          console.debug('tap-target '+JSON.stringify({type,t:Math.round(performance.now()),
            pointer:e.pointerId,source:e.pointerType,code:b.dataset.code,index:b.dataset.index,
            key:b.textContent.slice(0,28),x:Math.round(e.clientX),y:Math.round(e.clientY),
            owner:b.closest('.trade-controls')?'trade':b.closest('#pad')?'pad':b.closest('#island-map')?'atlas':'button'}));
        },{capture:true,passive:true});
    })()""")
def check_taps():
    # The opening Q and atlas gestures must not select the new overlay's buttons.
    down={}
    for e in doc['events']:
        if e['type']=='pointerdown':
            down[e['pointer']]=e
        if e['type']=='click':
            pressed=down.get(e['pointer'])
            if pressed and pressed.get('code') in ('KeyQ','KeyI'):
                must(pressed['owner']==e['owner'],('tap passed through',pressed,e))
def main():
    global page,cdp
    page=cdp=None
    size=opt.size or ('390x844' if opt.touch else '1056x660')
    width,height=map(int,size.split('x'))
    doc['options']={k:v for k,v in vars(opt).items() if k!='out'}
    doc['viewport']=size
    with sync_playwright() as engine:
        browser=engine.chromium.launch(channel=opt.channel,headless=True,args=['--mute-audio','--disable-background-timer-throttling'])
        try:
            page=browser.new_page(viewport=dict(width=width,height=height),has_touch=opt.touch,is_mobile=opt.touch,device_scale_factor=1)
            if opt.trace_taps:trace_taps()
            if opt.touch:cdp=page.context.new_cdp_session(page)
            page.set_default_timeout(6500)
            page.on('pageerror',lambda e:doc['errors'].append(str(e)[:220]))
            page.on('console',lambda e:doc['errors'].append(e.text[:220]) if e.type=='error' or 'INVALID_' in e.text else None)
            exercise()
            must(not doc['errors'],doc['errors'][:2])
            if opt.strict_ui:must(not doc['layout'],doc['layout'][:2])
            if opt.trace_taps:check_taps()
            doc['passed']=True
        except Exception as ex:
            doc['failure']=str(ex)[:1400]
            try:snap('failure');shot('failure')
            except Exception as secondary:log('unable to record failure',str(secondary)[:100])
            raise
        finally:
            doc['elapsed']=age()
            save()
            try:
                if cdp:cdp.detach()
                if page and not page.is_closed():page.context.close()
            finally:
                browser.close()
            doc['closed']=True
            save()
if __name__=='__main__':main()

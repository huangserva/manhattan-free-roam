"""Keyboard-only first street, followed by controlled close-ups or location tests.
   python3 tools/midtown/passing-live.py --dir ./tools/midtown/passing-proof
   Local server: node tools/midtown/passing-server.mjs [path-to-game]
"""
from pathlib import Path
import argparse, fcntl, json, time
from playwright.sync_api import sync_playwright
args=argparse.ArgumentParser()
args.add_argument('--url',default='http://127.0.0.1:5384')
args.add_argument('--dir',type=Path,required=True)
args.add_argument('--mode',choices=['ride','survey','studio','full','gallery','approaches'],default='ride')
args.add_argument('--sites',nargs='*',default=['village','perry','korea','wall','chinatown','flatiron'])
cfg=args.parse_args()
cfg.dir.mkdir(parents=True,exist_ok=True)
def log(*a): print(round(time.monotonic()-origin,2),*a,flush=True)
def shot(name):
    p.screenshot(path=str(cfg.dir/(name+'.jpg')),quality=92,timeout=12000)
def record(kind,data):
    (cfg.dir/(kind+'.json')).write_text(json.dumps(data,indent=1,ensure_ascii=False))

setup="""async ()=>{
  window.g=window.__game;
  g.audio.setMuted(true);
  const native=g.island.stories;
  const passing=native?null:(await import('/src/passing/index.js')).streetStories;
  window.found=native?g.island.book.found:new Set();
  const previous=new Set(found);
  window.events=[];window.steps=[];
  window.tt=0;
  window.report=()=>({
    time:tt,x:g.player.pos.x,z:g.player.pos.z,active:g.player.active,ride:g.player.cycling,speed:g.cycle.speed,
    d:Math.hypot(g.player.pos.x+1842.85,g.player.pos.z-2359.45),
    objects:g.scene.children.filter(o=>o.name.startsWith('passing-')||o.name==='street-corner')
      .map(o=>[o.name,o.position.x,o.position.z,o.geometry.index.count/3]),
    contacts:g.player.colliders.contacts.counts['street art']||0
  });
  window.st=native||passing({...g,found,onFind:e=>found.add(e.id)});
  const prior=g.island.update;
  g.island.update=(dt,hidden)=>{
    if(g.player.cycling&&g.player.keys.has('KeyW'))tt+=dt;
    prior(dt,hidden);
    if(!native)st.update(dt,hidden);
    if(found.size!==previous.size)for(const id of found)if(!previous.has(id)){
      events.push({name:id,...report()});previous.add(id);
    }
    if(g.player.cycling&&tt>0&&(!steps.length||tt-steps.at(-1).time>.25))steps.push(report());
  };
  if(!native){
    const bell=g.player.ringBell.bind(g.player);
    g.player.ringBell=()=>{const result=bell();if(result)st.ring();return result;};
  }
  return [st.entries.length,g.city.island.shops.length,native?'integrated':'standalone'];
}"""
def capture():
    p.on('pageerror',lambda e: errors.append(str(e)[:1000]))
    p.on('console',lambda e: errors.append(e.text[:1000]) if e.type=='error' or 'INVALID_' in e.text else None)
    if cfg.mode=='gallery':
        p.set_viewport_size(dict(width=1560,height=1080))
        for suffix in ('day','night'):
            p.goto(cfg.url+'/inspection?'+suffix,wait_until='domcontentloaded')
            p.wait_for_function('document.body.dataset.ready==="yes"')
            p.screenshot(path=str(cfg.dir/('gallery-'+suffix+'.jpg')),quality=92,full_page=True)
        return
    p.goto(cfg.url,wait_until='domcontentloaded')
    p.wait_for_function('window.__game || document.querySelector("#overlay.failed")',timeout=55000)
    log('boot',p.evaluate(setup))
    p.keyboard.press('Enter')
    p.wait_for_timeout(300)
    if cfg.mode in ('ride','full'):
        p.evaluate('()=>{g.island.perry()}')
        p.wait_for_timeout(400)
        log('start',p.evaluate('report()'))
        shot('start')
        p.keyboard.down('w')
        for i,t in enumerate([5.6,5.98,6.66,7.44,13.68,13.98,14.60,15.0]):
            p.wait_for_function('t=>tt>=t',arg=t,timeout=20000)
            log('riding',p.evaluate('report()'))
            shot('ride-'+str(i+1))
        p.keyboard.up('w')
        p.keyboard.press('l')
        log('found',p.evaluate('events'))
        record('ride',p.evaluate('({steps,events,now:report()})'))
    if cfg.mode in ('survey','full'):
        result=p.evaluate("""()=>{
           const answers=[];
          for(const e of st.entries){
            g.island.go({x:e.x,z:e.z,yaw:0},true);st.update(.017,false);
            const obj=g.scene.getObjectByName(e.id),touch=obj&&g.player.colliders.contacts.query(obj.position.x,obj.position.z,.15,1.52,.28);
            answers.push({name:e.id,loaded:!!obj,ride:g.player.cycling,found:found.has(e.id),
              touch:touch?.name,ring:st.ring(),position:obj?[obj.position.x,obj.position.z]:null,
              reason:g.cycle.reason});
          }
          st.dispose();
          return {answers,after:report()};
        }""")
        failed=[b for b in result['answers'] if not (b['loaded'] and b['ride'] and b['found'] and b['touch']=='street art' and b['ring'])]
        log('survey',len(result['answers']),failed,result['after']['contacts'])
        record('survey-live',result)
        if len(result['answers'])!=37 or failed or result['after']['contacts']:
            raise RuntimeError('Check the missed locations and traffic reasons in survey-live.json')
    if cfg.mode=='approaches':
        result=p.evaluate("""()=>{
          if(!g.island.approach)throw Error("Game integration required");
          return st.entries.map(e=>{
            const ready=g.island.approach(e);g.island.update(.01,false);
            const gap=Math.hypot(e.x-g.player.pos.x,e.z-g.player.pos.z);
            return {id:e.id,ready,ride:g.player.cycling,lit:!!g.scene.getObjectByName(e.id),gap};
          });
        }""")
        record('approaches',result)
        failed=[m for m in result if not (m['ready'] and m['ride'] and m['lit'])]
        log('approaches',len(result),failed)
        if len(result)!=37 or failed:
            raise RuntimeError('Check the starting positions and display loads in approaches.json')
    if cfg.mode=='studio':
        for name in cfg.sites:
            snap=p.evaluate("""name=>{
                const e=st.entries.find(e=>e.id==='passing-'+name);
                if(!e)return false;
                g.island.go({x:e.x,z:e.z},true);st.update(.01,false);
                const obj=g.scene.getObjectByName(e.id);
                if(!obj)return false;
                const N=obj.rotation.y-.226;
                const pos={x:obj.position.x+Math.sin(N)*5.37,z:obj.position.z+Math.cos(N)*5.37,
                   yaw:-N,pitch:.067};
                g.island.go(pos);st.update(1.68,false);
                return report();
            }""",name)
            if not snap:log(name,'no prop');continue
            p.wait_for_timeout(260);shot('still-'+name)
    log('errors',len(errors),errors[:2])
with open('/tmp/manhattan-play-qa-27.lock','a') as lock:
    print('Waiting for independent WebGL test slot',flush=True)
    fcntl.flock(lock,fcntl.LOCK_EX)
    origin=time.monotonic()
    with sync_playwright() as w:
        b=w.chromium.launch(channel='chrome',headless=True,args=['--mute-audio','--disable-background-timer-throttling'])
        try:
            p=b.new_page(viewport={'width':1280,'height':720},locale='zh-CN')
            p.set_default_timeout(32000);errors=[]
            capture()
        finally:
            b.close()
            if errors:
                record('errors',errors[:15]);log('errors',errors[:2])
            log('closed')
    if errors: raise RuntimeError('WebGL issues, see errors.json')

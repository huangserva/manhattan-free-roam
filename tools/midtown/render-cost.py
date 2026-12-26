"""Compare local production builds with a fixed camera path and render settings.

Requires Python 3.10+, Playwright and Chrome. Example after npm run build:
  python3 tools/midtown/render-cost.py dist --shots street red plant --out check.json
  python3 tools/midtown/render-cost.py old/dist dist --shots street --frames 240
  python3 tools/midtown/render-cost.py dist --ab --shots street --full
  python3 tools/midtown/render-cost.py dist --pixels --frames 5 --images check

Times are requestAnimationFrame intervals, not measured GPU time. Recording and
readbacks are a separate mode. --ab alternates the main-view culler off/on/on/off
inside one game. --pixels re-renders the very same frame without that culler.
"""
import argparse
import base64
import http.server
import json
import math
import statistics
import threading
from functools import partial
from pathlib import Path

from playwright.sync_api import sync_playwright


class Server(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def log_message(self, *args):
        pass

    def handle(self):
        try:
            super().handle()
        except (ConnectionResetError, BrokenPipeError):
            pass


def ground(e, n, y):
    return [465+.8746*e+.4848*n, y, -239.5+.4848*e-.8746*n]


def roof(u, v, h):
    a = .501063294474357
    return [644.3+u*math.cos(a)-v*math.sin(a), 190+h,
            -310.4+u*math.sin(a)+v*math.cos(a)]


def views(t):
    # Daytime close views and a continuous night walk. Keep the original pose,
    # lens and resolution for all runs, including the half-covered arcade.
    return {
        'street': ((-126.5+t*8, 37.5+t*.34, 2.22-t*.19), (-92+t*6.5,49.3,5.68-t*.6), 53),
        'red': ((-99.4+4.2*t,42.45+.24*t,1.95-.04*t), (-98.4+.94*t,49,2.85+.28*t), 54),
        'plant': ((7.15+t*9,24.6-t*2.1,12.82-t*2.19), (19.9+t*.65,6.43+t*.61,1.55), 48.5),
        'books': ((-142.36+t*2.48,45.3+t*.51,1.73), (-140.27+t*1.01,49.2,2.08-t*.15), 61),
        'theatre': ((-65.9-t*6,39.47+t*.27,2.35), (-78.3+t*.45,49.3,4.72+t*.93), 61),
        'fifth': ((52+t*56,40,3.2), (118,46,6), 62),
        'up': ((-100,40,2), (-117,55,42), 72),
        'reverse': ((68.5-t*22,41.0,2.31), (-51.0-t*6.5,36.,3.8), 64),
        'rise': ((-74+46*t,41.25,1.73+82*t*t), (12,0,3+17*t), 62),
        'plaza': ((-45+t*55,40,2), (0,1,6), 65),
        'tree': ((4+t*56,-5,2+t*6), (0,0,7), 60),
    }


def course(name, count):
    transform = roof if name == 'plant' else ground
    route = []
    for i in range(count):
        pos, aim, fov = views(i/(count-1))[name]
        route.append(dict(pos=transform(*pos), aim=transform(*aim), fov=fov))
    return route


BOOT = """async () => {
  const g=window.__game;
  g.audio.setMuted(true);
  g.recorder.playStart({width:1280,height:720,dark:true});
  if (g.study) {
    await g.study.prepare();
    for (const part of [g.study.avenue,g.study.street,g.study.roof])
      if (part.error || !part.mesh) throw Error('Missing district: '+part.error);
  }
  g.xmas.gifts.begin(g.player.colliders,g.player.pos);
  g.env.uTime.value=0;
  const gl=g.renderer.getContext(),db=gl.getExtension('WEBGL_debug_renderer_info');
  return db?gl.getParameter(db.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
}"""

TRIAL = """async ({cams,dark,samples,scale,mode,pictures}) => {
  const g=window.__game,{renderer,post,recorder,scene}=g;
  const gl=renderer.getContext(),info=renderer.info,original=scene.userData.winterView;
  if (!original && mode!=='normal') throw Error('Missing winterView for comparison');
  const poses=cams.map(({pos,aim,fov})=>{
    const cam=new g.THREE.PerspectiveCamera();
    cam.position.fromArray(pos);cam.lookAt(...aim);
    return {pos,quat:cam.quaternion.toArray(),fov};
  });
  const next=()=>new Promise(requestAnimationFrame);
  const draw=i=>{recorder.playTick(1/30,poses[i]);post.render()};
  const read=a=>gl.readPixels(0,0,1280,720,gl.RGBA,gl.UNSIGNED_BYTE,a);
  const flush=()=>gl.readPixels(1,2,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  const test=mode==='pixels';
  const a=test && new Uint8Array(1280*720*4), b=test && new Uint8Array(a.length);
  const images=[], results=[], saved=info.autoReset;
  try {
    if(mode==='off')scene.userData.winterView=null;
    post.samples=samples;post.setSize(1280,720,scale);g.setNight(dark);
    for(let i=0;i<48;i++) recorder.playTick(.05,poses[0],true);
    for(let i=0;i<38;i++){await next();draw(0)}
    flush();await next();await next();
    info.autoReset=false;
    let last=await next();
    for(let i=0;i<poses.length;i++){
      info.reset();
      const t0=performance.now();
      draw(i);
      const cpu=performance.now()-t0;
      const {calls,triangles}=info.render;
      if(pictures)images.push(renderer.domElement.toDataURL('image/png').split(',')[1]);
      let changed=0, peak=0, delta=0;
      if(test){
        read(a);
        scene.userData.winterView=null;post.render();read(b);
        scene.userData.winterView=original;
        for(let j=0;j<a.length;j+=4){
          const d=Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]));
          changed+=d>6;peak=Math.max(d,peak);delta+=d;
        }
      }
      const t=await next();
      results.push({ms:+(t-last).toFixed(3),calls,triangles,cpu:+cpu.toFixed(2),
        ...(test?{changed,peak,mean:delta/(a.length/4)}:{})});
      last=t;
    }
    flush();
    return {results,images,error:gl.getError(),scale:post.scale,samples:post.samples};
  }finally{
    scene.userData.winterView=original;info.autoReset=saved;
  }
}"""


def trial(page, config, build, name, samples, scale, mode):
    pictures = config.images is not None
    data = page.evaluate(TRIAL, dict(cams=course(name, config.frames), dark=name not in ('red', 'plant'),
                          samples=samples, scale=scale, mode=mode, pictures=pictures))
    assert (data['samples'], data['scale']) == (samples, scale) and not data['error']
    for i, frame in enumerate(data.pop('images')):
        f = config.images / f'{build}-{name}-{i:03}.png'
        f.write_bytes(base64.b64decode(frame))
    results = data['results']
    summary = dict(name=name, samples=samples, scale=scale, mode=mode)
    for key in ['calls','triangles','cpu']:
        summary[key] = statistics.median(row[key] for row in results)
    if mode == 'pixels':
        summary['maxPixelsOver6'] = max(row['changed'] for row in results)
        summary['maxChannelError'] = max(row['peak'] for row in results)
        summary['maxMeanError'] = max(row['mean'] for row in results)
    elif not pictures:
        times = sorted(row['ms'] for row in results)
        summary['hz'] = round(1000*len(times)/sum(times), 2)
        summary['p95ms'] = times[math.ceil(.95*len(times))-1]
    print(build, summary, flush=True)
    return dict(**summary, frames=results)


def run(browser, folder, config, job):
    handler = partial(Server, directory=str(folder.resolve()))
    with http.server.ThreadingHTTPServer(('127.0.0.1',0), handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        page = browser.new_page(viewport=dict(width=1280,height=720), device_scale_factor=1)
        try:
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)[:500]))
            page.on('console', lambda e: errors.append(e.text[:500]) if e.type=='error' else None)
            page.add_init_script('let seed0=10923;Math.random=()=>((seed0=Math.imul(1664525,seed0)+1013904223|0)>>>0)/4294967296;')
            page.goto(f'http://127.0.0.1:{server.server_port}/?start=xmas&lang=zh',
                      wait_until='domcontentloaded', timeout=120000)
            page.wait_for_function('!!window.__game', timeout=120000)
            gpu = page.evaluate(BOOT)
            print(folder, gpu, flush=True)
            sizes = [(4,1)] if config.full or config.pixels or config.images else [(2,.69),(4,1)]
            modes = ['off','on','on','off'] if config.ab else ['pixels' if config.pixels else 'normal']
            checks = []
            for name in config.shots:
                for samples,scale in sizes:
                    for mode in modes:
                        checks.append(trial(page, config, job, name, samples, scale, mode))
                        assert not errors, errors
            return dict(build=str(folder), chrome=browser.version, gpu=gpu, trials=checks)
        finally:
            page.close()
            server.shutdown()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('build', nargs='+', type=Path)
    parser.add_argument('--frames', type=int, default=180)
    parser.add_argument('--shots', nargs='+', choices=views(0), default=['street','red','plant'])
    parser.add_argument('--out', type=Path)
    parser.add_argument('--images', type=Path)
    parser.add_argument('--ab', action='store_true')
    parser.add_argument('--full', action='store_true')
    parser.add_argument('--pixels', action='store_true')
    config = parser.parse_args()
    if config.frames<2 or config.ab and (config.images or config.pixels):
        parser.error('Use 2 or more frames; separate timed --ab from image capture.')
    if config.images:
        config.images.mkdir(parents=True, exist_ok=True)
    reports = []
    with sync_playwright() as pw:
        chrome = pw.chromium.launch(channel='chrome', headless=True,
            args=['--mute-audio','--disable-background-timer-throttling','--enable-unsafe-swiftshader'])
        try:
            for job,folder in enumerate(config.build):
                if not (folder / 'index.html').is_file():
                    parser.error(f'Run the Vite build first. No index.html in {folder}')
                reports.append(run(chrome, folder, config, job))
        finally:
            chrome.close()
    if config.out:
        config.out.write_text(json.dumps(reports, indent=2)+'\n', encoding='utf-8')

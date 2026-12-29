import { L, EN } from './lang.js'; // (first: it puts the page into the visitor's language)
import * as THREE from 'three';
import {shopEntrance} from './island/shop-link.js';
import { env, setNight, skyMaterial, bakeClouds, bakeStreetLight } from './shaders.js';
import { buildCity, buildingsMesh } from './city.js';
import { buildingMaterial } from './shaders.js';
import {streetWindow} from './island/sightlines.js';
import {cityFocus} from './island/draw.js';
import {perry} from './island/courses.js';
import {viewpoints as overlooks,placeOverlook,flightLens,flightStreet} from './island/horizon/flights.js';
import {isVent} from './island/horizon/piers.js';
import {cruise} from './island/horizon/cruise.js';
import {approach} from './island/horizon/approach.js';
import {FlightResolution} from './island/horizon/resolution.js';
import {waterReturn} from './island/horizon/mirror.js';
import {addFerries} from './island/horizon/ferries.js';
import {addSpans,towerFootprint} from './island/horizon/spans.js';
import {touchControls} from './midtown/input-mode.js';
import {addHorizon} from './island/horizon/skyline.js';
import { loadCity, waterfront, omitBridgeTowers } from './island/world.js';
import { roomStream } from './island/rooms.js';
import { localLightMap } from './island/lighting.js';
import { addIslandIcons, iconSites } from './island/icons.js';
import { streetContacts } from './cycle/contact.js';
import { installCycle } from './cycle/index.js';
import { handlebarLens } from './cycle/visor.js';
import { shareFronts } from './island/party-walls.js';
import { RideResolution } from './cycle/resolution.js';
import { islandGame } from './island/game.js';
import { Colliders, Tops } from './collide.js';
import {guardLandmarks} from './island/landmark-piers.js';
import {atBend} from './island/park-arch-plan.js';
import { SolidField } from './contacts.js';
import { Player } from './player.js';
import { Cars, parkCars, CAR_TYPES } from './cars.js';
import { RoadGraph, Traffic } from './traffic.js';
import { Vehicle } from './drive.js';
import { Nav } from './nav.js';
import { parkTrail } from './island/park-trail.js';
import { parkRails } from './island/park-rails.js';
import { leafFall } from './island/autumn.js';
import { Trees, treeImages } from './trees.js';
import { SunShadow } from './shadows.js';
import { LightShow } from './lightshow.js';
import { streetEncounters } from './midtown/encounters.js';
import { souvenirAlbum } from './midtown/album.js';
import { fastest, recordTime } from './midtown/progress.js';
import { districtPlaces } from './midtown/guide.js';
import { winterMarket } from './midtown/market.js';
import { cityBlocks } from './midtown/blocks.js';
import { wireCrossing } from './midtown/crossing.js';
import { districtStudy, stageWindows } from './midtown/index.js';
import { addRoofDetails } from './roofs.js';
import { addSurroundings } from './surroundings.js';
import { Surfaces } from './surfaces.js';
import { GameAudio } from './audio.js';
import { People } from './people.js';
import { Pedestrians } from './pedestrians.js';
import { startModels, finishModels, streaming } from './web-models.js';
import { loadLandmarkModels, placeLandmarks, streetBodies } from './landmarks.js';
import { addBridgeStructures } from './bridges.js';
import { Director } from './director.js';
import { createDirectorUI } from './director-ui.js';
import { createRecorder } from './recorder.js';
import { createPost } from './post.js';
import { createXmas, xmasStreetLights, TREE } from './xmas.js';
import { clearGardens, grid } from './xmas-circuit.js';
import { createStreet } from './street.js';
import { createCarry } from './carry.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene');
const overlay = $('overlay');
const overlayTitle = $('overlay-title');
const overlayText = $('overlay-text');

const entry = document.body.dataset.entry;
const shopEntry = document.body.dataset.shop;
const winterMode = entry === 'winter';
// The Village is kilometres away from West 50th. Its riding and morning
// routes need the directory for navigation, but never start inside a shop.
const villageEntry = ['1','post'].includes(document.body.dataset.ride) &&
  !new URLSearchParams(location.search).has('neighbour');
const packs = $('overlay-packs');
let failed = false;
function cannotStart(title, message) {
  failed = true;
  overlay.classList.remove('ready', 'hidden');
  overlay.classList.add('failed');
  overlay.inert = false;
  overlayTitle.textContent = title;
  overlayText.textContent = L('重新加载', 'Try again');
  overlayText.disabled = false;
  overlayText.onclick = () => location.reload();
  packs.textContent = message;
  document.querySelector('.quarter-script').hidden = true;
}
function getRenderer() {
  try {
    return new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  } catch (err) {
    cannotStart(L('无法启动 3D 画面', 'WebGL 2 unavailable'),
      L('请在浏览器中开启图形加速，或换用支持 WebGL 2 的浏览器。', 'Enable graphics acceleration or open this page in a browser that supports WebGL 2.'));
    throw err;
  }
}
const renderer = getRenderer();
// Fetch the code for the starting district while the model packs arrive.
// If the network drops out, boot handles the failure and offers a retry.
const winterRoute = winterMode ? import('./midtown/postcard.js') : null;
if (winterMode) {
  if(!villageEntry)Promise.all([
    winterRoute, import('./midtown/avenue.js'), import('./midtown/promenade.js'),
    import('./midtown/winter-light.js').then(m => m.prepareStreetMaps()),
    import('./midtown/deck.js').then(m => m.prepareFittings())
  ]).catch(() => {});
}
const canopyMaps=treeImages();
startModels((done, total) => {
  if (failed) return;
  packs.textContent = done === total ? '' : L(`已处理 ${done} / ${total} 组城市模型`, `City models · ${done} of ${total} groups`);
});
const touchMode = new URLSearchParams(location.search).get('touch');
const useTouch = touchControls(touchMode);
const touchModule = useTouch ? import('./midtown/touch.js') : null;
if (useTouch) {
  document.body.classList.add('touch');
  if (document.body.dataset.ride === 'cinema') document.querySelector('.quarter-script').textContent =
    L('点「响铃」请放映师开场。再点一次，给石柱上的夜空添一朵烟花。','Tap Bell to light up Federal Hall. Tap again to paint the sky with fireworks.');
  if (document.body.dataset.ride === 'train') document.querySelector('.quarter-script').textContent =
    L('等红色和银色列车一起经过，点「响铃」拍照。点「全岛」看特刊。','Tap Bell as the red and silver trains pass together. Tap Guide to read the special edition.');
  if (document.body.dataset.ride === 'concourse') document.querySelector('.quarter-script').textContent =
    L('点「响铃」，看左边的天际线亮起来。向上推住左摇杆，沿着柱廊骑到另一扇橱窗。','Tap Bell and watch the skyline light up on your left. Push up on the left stick to ride to the other window.');
  if (document.body.dataset.ride === 'arch') document.querySelector('.quarter-script').textContent =
    L('点「响铃」，看看钟楼下开过的小火车。向前推住左摇杆，从左边的大拱门骑过去。','Tap Bell to set the clockwork train in motion. Push the left stick up to ride through the left road arch.');
  if (document.body.dataset.ride === 'shed') document.querySelector('.quarter-script').textContent =
    L('点「响铃」，抬头看艺术中心外墙上的灯光。等灯光熄灭，再点一次。向前推住左摇杆继续骑行。','Tap Bell to light up the silver shell. Tap again when the lights fade. Push the left stick up to ride on.');
  if (document.body.dataset.ride === 'spray') document.querySelector('.quarter-script').textContent =
    L('先点「响铃」，等水流升高，向上推住左摇杆从水拱底下穿过去。点「全岛」收下照片。','Tap Bell, wait for the arch to rise and push the left stick up to ride through. Tap Guide for your photo.');
  if (document.body.dataset.ride === 'sail') document.querySelector('.quarter-script').textContent =
    L('今晚是西奥最后一次值班。按住左摇杆向前绕过三座水池，等他放船。点「全岛」收下明信片。','It’s Theo’s last shift. Hold the left stick forward for one lap. When his paper boat sets sail, tap Guide for your postcard.');
  if (document.body.dataset.ride === 'hour') document.querySelector('.quarter-script').textContent =
    L('点「响铃」给橱窗上发条。拍到第一张照片后，从 ••• 切换昼夜，再响一次铃。点「全岛」看合刊。','Tap Bell to wind the clock. After the first picture, use ••• to change the time of day. Ring again and tap Guide to see both photos.');
  if (document.body.dataset.ride === 'coffee') document.querySelector('.quarter-script').textContent =
    L('向前推住左摇杆。停在条纹伞旁时点「响铃」接过咖啡。继续向前骑，到了剧院再响铃。','Hold the left stick forward. Tap Bell at the cart, then again at the theatre.');
  if (document.body.dataset.ride === 'news') document.querySelector('.quarter-script').textContent =
    L('点「响铃」问路。向上推住左边摇杆，单车会在气球旁停下。再点「响铃」拍张照片。','Tap Bell to ask the seller. Hold the left stick forward to stop by the balloons. Tap Bell again to take a photo.');
  if (document.body.dataset.ride === 'post') {
    document.querySelector('.quarter-script').textContent =
      L('向上推住左边摇杆，单车会在红门前停下。点「响铃」送报，等邻居坐下再点一次，拍张头版照。','Push the left stick up to ride to the red door. Tap Bell to throw. Tap again when your neighbour sits down for a portrait.');
  }
  if (document.body.dataset.ride === 'park') document.querySelector('.quarter-script').textContent =
    L('向上推住左侧摇杆，沿着林荫路跟骑。遇到行人请点按刹车让行。','Hold the left stick forward to follow the loop. Tap Brake to let walkers cross.');
  if (entry === 'winter' && !document.body.dataset.ride && !shopEntry) document.querySelector('.quarter-script').textContent =
    L('在西 50 街寄出雪夜明信片，或从西村出发骑行。点按「全岛」就能查找店铺和委托。','Send a postcard on West 50th or ride from the Village. Tap Guide for shops and errands.');
  if (entry === 'xmas') document.querySelector('.quarter-script').textContent =
    L('穿过天使长廊。从 ••• 乘坐雪橇，向烟囱投递礼物。','Walk the Channel Gardens. Ride the sleigh via ••• to deliver gifts.');
  if (entry === 'fly') document.querySelector('.quarter-script').textContent =
    L('从 ••• 选择「空中环游 / 停留」或「下一个观景点」。拖动画面就能自己飞。','Use ••• to start a flyover or change viewpoints. Drag to take the controls.');
  document.querySelector('.quarter-help').textContent = L(
    '左侧摇杆移动，右侧滑动转向。横屏更方便操作。',
    'Move with the left stick. Drag to look. Landscape recommended.');
}
const pixelRatio = Math.min(window.devicePixelRatio || 1, useTouch ? 1.5 : 2);
renderer.setPixelRatio(pixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
bakeClouds(renderer);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.4, 20000);
const post = createPost(renderer, scene, camera); // glow, highlights, grading; and motion blur for recordings

const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), skyMaterial());
sky.scale.setScalar(9000);
sky.renderOrder = -100;
sky.frustumCulled = false;
scene.add(sky);

let world = null; // { stats, lights, trees }
let player = null;
let city = null;
let nightTarget = 0;
let bellTime = 0;
let sleighSince = -100; // when the player last took the sleigh's reins (the hint shows for a few seconds)
let study, winter, blocks, encounters, market, album, island, icons, parkDetail, rooms, relight, prow, circle, shed, parkArch, concourse;
let paused = false, pauseMute = false, showMap = null;
let directorUI = null; // the shot-design panel (F9)
let recorder = null; // records a shot to video, frame by exact frame (Z in the shot panel)
let nav = null; // minimap, search, route
let trees = null, windfall=null, parks=null;
let shadow = null, skyline = null, skyIndex = -1, movedSky = false;
let people = null; // draws passers-by and the player's figure
const crowd = [];
// Cull instances, not simulation. A mirrored sphere protects reflections on
// the wet road and the extra angle matches the offscreen lens.
const frameBounds=new THREE.Frustum(),projView=new THREE.Matrix4(),subject=new THREE.Sphere();
function inView(o,r){
  subject.center.set(o.x,o.y||0,o.z);
  subject.radius=r+.137*subject.center.distanceTo(camera.position);
  if(frameBounds.intersectsSphere(subject))return true;
  subject.center.y=-subject.center.y;
  return frameBounds.intersectsSphere(subject);
}
let contact = null;
let peds = null; // passers-by (simulation only; people draws them)
const movers = [], yieldTo = [];
const myCar = { x: 0, y: 0, z: 0, h: 0, v: 0 }, myFeet = { x: 0, y: 0, z: 0 }, pedFocus = { x: 0, y: 0, z: 0 };
const audio = new GameAudio(); // silent until the first click (browsers require a gesture)
let lastThud = 0;
let lightShow = null;
const aim = new THREE.Vector3();
// Fire a ball of light where the camera is looking; the show only reads at night, so night falls with the first shot.
function fireLight() {
  if (!lightShow || !player.active) return;
  if (lightShow.fire(camera.position, camera.getWorldDirection(aim))) {
    nightTarget = 1;
    audio.fire();
    if (!lightShow.formation) {
      // the drones write their word a kilometre ahead, facing whoever fired
      const yaw = Math.atan2(aim.x, -aim.z), ahead = 1100;
      const centre = [camera.position.x + Math.sin(yaw) * ahead, Math.max(520, camera.position.y + 260), camera.position.z - Math.cos(yaw) * ahead];
      lightShow.startDrones({ centre, yaw: (yaw * 180) / Math.PI, from: [centre[0], centre[2]] }, env.uTime.value + 5);
    }
  }
}
let cars = null; // car meshes
let traffic = null; // self-driving cars
const loose = []; // cars the player has driven (and maybe left somewhere)
const nearby = []; // scratch list

// The closest car the player could get into from where they stand.
function carInReach() {
  const p = player.pos, feet = p.y - 1.7;
  let best = null, bd = 4.6 * 4.6;
  for (const v of loose) {
    const d = (v.x - p.x) ** 2 + (v.z - p.z) ** 2;
    if (d < bd && Math.abs(v.y - feet) < 2.5) { bd = d; best = v; }
  }
  if (feet < 2.5)
    for (const c of cars.parkedNear(p.x, p.z, 4.6, nearby)) {
      const d = (c.x - p.x) ** 2 + (c.z - p.z) ** 2;
      if (d < bd) { bd = d; best = c; }
    }
  // beside a car that is only on show (xmas.js), the one to get into must be the one being looked at:
  // a car off to the side or behind is not offered
  if (best && xmas && xmas.showpieceNear(p.x, p.z, 4.5)) {
    const dx = best.x - p.x, dz = best.z - p.z, ahead = (Math.sin(player.yaw) * dx - Math.cos(player.yaw) * dz) / (Math.hypot(dx, dz) || 1);
    if (ahead < 0.7) best = null;
  }
  if(best) {
    // Walking into the bookshop should never offer a car on the other side of
    // the pavement. Close to a door it remains possible to board facing away.
    const dx=best.x-p.x,dz=best.z-p.z;
    if(winterMode && bd>2.74*2.74 &&
      dx*Math.sin(player.yaw)-dz*Math.cos(player.yaw)<.28*Math.sqrt(bd))return null;
    if(!player.clearBoardingPath(p.x,p.z,feet,best.x,best.z,best.y||0))return null;
  }
  return best;
}
function leaveCar() {
  if (player.mode !== 'drive') return false;
  if (player.speed >= 3) {
    toast(L('请先刹车，停稳后再下车。','Brake to a stop before getting out.'));
    return false;
  }
  if (!player.exit()) {
    toast(L('车门被挡住了，请把车挪到空地。','No room to get out. Move the car into an open space.'));
    return false;
  }
  audio.door();
  return true;
}
function enterCar() {
  if (player.mode !== 'walk') return;
  let car = carInReach();
  if (!car) return;
  if (!(car instanceof Vehicle)) {
    // a parked car comes off the kerb and becomes a real, driveable one
    cars.removeParked(car);
    car = new Vehicle(car.type, car.tint, car.x, car.z, car.h);
    loose.push(car);
  }
  player.enter(car);
}
// Everything solid a driven car can bump into right now: each other car as two circles, nose and tail.
const solids = [];
function addSolid(c, len, r, extra) {
  const off = len * 0.26, sin = Math.sin(c.h), cos = Math.cos(c.h);
  const y = c.y || 0;
  solids.push({ x: c.x + sin * off, y, z: c.z - cos * off, r, ...extra }, { x: c.x - sin * off, y, z: c.z + cos * off, r, ...extra });
}
function solidsAround(v) {
  solids.length = 0;
  for (const c of traffic.cars) if ((c.x - v.x) ** 2 + (c.z - v.z) ** 2 < 900) addSolid(c, c.half * 2, c.half > 3 ? 1.4 : 1.1, { car: c });
  for (const c of cars.parkedNear(v.x, v.z, 14, nearby)) addSolid(c, 4.6, 1.1, { parked: c });
  for (const c of loose) if (c !== v && (c.x - v.x) ** 2 + (c.z - v.z) ** 2 < 400) addSolid(c, c.len, 1.1, { loose: c });
  return solids;
}
// Cars the player rams get knocked along: a parked one comes off the kerb, and both kinds then slide to a stop.
function applyShoves() {
  for (const s of solids) {
    if (!s.shove) continue;
    let car = s.loose;
    if (s.parked && !s.parked.gone) {
      cars.removeParked(s.parked);
      car = new Vehicle(s.parked.type, s.parked.tint, s.parked.x, s.parked.z, s.parked.h);
      loose.push(car);
    }
    if (car) {
      car.vx += s.shove.vx;
      car.vz += s.shove.vz;
    }
  }
  // keep the pile of abandoned cars bounded: the oldest ones quietly disappear
  while (loose.length > 80) loose.splice(loose[0] === player.vehicle ? 1 : 0, 1);
}
const COAST = { f: 0, r: 0, handbrake: true, boost: false };

const drawn = new THREE.Vector2();
const fitBars = handlebarLens(camera,scaleLights);
const fitSky = flightLens(camera,scaleLights);
let skyLens=null,lightAtDusk=false;
function chooseSky(i){
  skyIndex=i;
  movedSky=true;
  skyLens=overlooks[i];
  $('sky-label').textContent=L(skyLens.zh,skyLens.en);
}
const glide=cruise(chooseSky);
let prepareFlight;
// the street lights are points: their size on screen follows the picture's height and the lens
function scaleLights() {
  if (world) world.lights.material.uniforms.uScale.value = (renderer.getDrawingBufferSize(drawn).y * post.scale) / (2 * Math.tan((camera.fov * Math.PI) / 360));
}
function resize() {
  if (recorder && recorder.busy) return; // a recording has its own picture size; the window's comes back after it
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.getDrawingBufferSize(drawn);
  post.setSize(drawn.x, drawn.y, Math.round(quality.steps[quality.step][1] * quality.cap() * 100) / 100);
  scaleLights();
  if (paused || nav?.searching) post.render();
}
window.addEventListener('resize', resize);
// Draw at exactly w x h pixels whatever the window's size (for recording). Returns a function that undoes it.
function viewport(w, h) {
  const fov = camera.fov;
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  post.samples = 4;
  post.setSize(w, h, 1);
  scaleLights();
  return () => {
    renderer.setPixelRatio(pixelRatio);
    camera.fov = fov;
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.getDrawingBufferSize(drawn);
    post.samples = quality.steps[quality.step][0];
    post.setSize(drawn.x, drawn.y, Math.round(quality.steps[quality.step][1] * quality.cap() * 100) / 100);
    scaleLights();
  };
}

// ---------------------------------------------------------------- input
const locked = () => document.pointerLockElement === canvas;
let queuedJump = false;
function releaseControls() {
  queuedJump = false;
  dragging = false;
  player?.keys.clear();
  winter?.cancel?.();
  touch?.release();
}
function pause(showMenu=true) {
  if (!player?.active || recorder?.busy || nav?.searching || failed) return;
  releaseControls();
  player.active = false;
  paused = true;
  island?.pauseClock();
  pauseMute = audio.muted;
  audio.setMuted(true);
  // A shop counter or the atlas already owns the screen and focus. Do
  // not fade a second pause card in underneath it, then out on return.
  if(showMenu){
    overlayTitle.textContent = L('已暂停', 'Paused');
    overlayText.textContent = L('继续游戏', 'Resume');
    overlay.inert = false;
    overlay.classList.remove('hidden');
    overlayText.focus({preventScroll:true});
  }
  document.body.classList.add('paused');
  if (locked()) document.exitPointerLock?.();
}
let rideStart = !!document.body.dataset.ride;
let browseStart=false;
function start(view) {
  if (!player || !overlay.classList.contains('ready') || nav?.searching) return;
  if (paused) {
    paused = false;
    audio.setMuted(pauseMute);
    document.body.classList.remove('paused');
    clock.getDelta();
  }
  if(rideStart){
    browseStart=false;
    if(!player.cycling)island?.perry();
    rideStart=false;
  }
  player.active = true;
  audio.unlock();
  overlay.classList.add('hidden');
  overlayText.blur();
  overlay.inert = true;
  if((browseStart||view==='shops')&&island?.atlas) {
    browseStart=false;
    island.atlas.open('shops');
    return;
  }
  if (touch?.enabled) return;
  // Some embedded browsers refuse pointer lock; dragging with the mouse button held still works there.
  try {
    canvas.requestPointerLock?.()?.catch?.(() => $('mouse-hint').textContent = L('按住拖动转向', 'hold the button and drag to look'));
  } catch {
    $('mouse-hint').textContent = L('按住拖动转向', 'hold the button and drag to look');
  }
}
overlay.addEventListener('click', e => {
  if(e.target.closest('#browse-shops') && island?.atlas && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey){
    e.preventDefault();
    start('shops');
    return;
  }
  if(e.target.closest('#ride-now'))rideStart=true;
  if (!e.target.closest('a') && (!paused || e.target.closest('#overlay-text'))) start();
});
canvas.addEventListener('click', () => {
  if (player?.active && !locked() && !touch?.enabled) start();
});
document.addEventListener('pointerlockchange', () => {
  if (!locked()) pause();
});
let dragging = false;
canvas.addEventListener('mousedown', () => {
  dragging = true;
  // with the mouse captured, a click fires too (on the sleigh, it lets a present go)
  if (locked()) player?.mode === 'sleigh' ? dropGift() : fireLight();
});
window.addEventListener('mouseup', () => (dragging = false));
window.addEventListener('mousemove', (e) => {
  if (!player?.active) return;
  if (locked() || dragging) player.look(e.movementX, e.movementY);
});
window.addEventListener('keydown', (e) => {
  if (atlasActive() || album?.open || !player || !recorder || e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
  if (recorder.busy && !recorder.playing) {
    // nothing may disturb a recording; Esc ends it early and keeps what was recorded
    // (a played-through capture, tools/xmas-capture.mjs, is the exception: its keys are the player's)
    if (e.code === 'Escape') recorder.cancel();
    e.preventDefault();
    return;
  }
  if (nav?.searching && e.code === 'Escape') {
    nav.closeSearch(null);
    return;
  }
  if (!player.active) {
    if (!e.repeat && !nav?.searching && !e.target.closest?.('a') &&
        ['Enter', 'Space'].includes(e.code) && overlay.classList.contains('ready')) {
      e.preventDefault();
      if(e.target.closest('#ride-now'))rideStart=true;
      start();
    }
    return;
  }
  if (directorUI.handleKey(e)) return; // the shot panel's own keys, and any key while a shot plays
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  command(e.code,e);
});
function atlasActive(){return island?.modal;}
function command(code, e) {
  if(atlasActive())return;
  if(!recorder?.busy&&island?.command(code))return;
  if(player?.cycling && (['KeyE','KeyR','KeyV'].includes(code)||/^Digit[1-6]$/.test(code)))player.stopCycle();
  if (code === 'Escape') return pause();
  if (code === 'KeyP' && album && player.active && !recorder.busy) {
    pause();
    try { album.show(); }
    catch (error) {
      start();
      console.warn('Postcard preview unavailable',error);
      toast(L('无法生成明信片，请稍后再试。','Could not make a postcard. Please try again.'));
    }
    return;
  }
  // K is both a tap and a sustained input (e.g. winding the clock).
  if (code === 'KeyK') player.keys.add(code);
  if (encounters?.key(code)) {
    if (code === 'KeyJ') winter?.cancel?.();
    return;
  }
  if (winter?.key(code, e)) return;
  if (code === 'KeyN') {
    showMap = !document.body.classList.contains('show-map');
    return;
  }
  if (code === 'Space' && player.mode === 'walk' && !player.cycling && player.onGround) queuedJump = true;
  player.keys.add(code);
  if (code === 'KeyF') {
    document.body.classList.remove('no-hud');
    return nav.openSearch();
  }
  if (code === 'KeyG') fireLight();
  if (code === 'KeyM') audio.setMuted(!audio.muted);
  if (code === 'KeyC' && player.mode === 'walk') player.thirdPerson = !player.thirdPerson;
  if(glide.active)glide.interrupt(code);
  if (code === 'KeyV') player.toggleMode();
  if(skyline && player.mode==='fly' && !recorder?.busy){
    if(code==='KeyO'){
      glide.toggle(player,skyIndex);
      return;
    }
    const i=code==='NextSky'?(skyIndex+1)%overlooks.length:overlooks.findIndex(v=>v.key===code);
    if(i>=0 && placeOverlook(player,overlooks[i])){
      glide.stop();
      lightAtDusk=false;
      chooseSky(i);
      if(code==='KeyU'){
        lightAtDusk=nightTarget===0;
        glide.start(player,i);
      }
      if(useTouch||showMap)toast(L(skyLens.zh,skyLens.en));
    }
  }
  // R: take the reins of the Christmas sleigh, or let it go back to its round
  if (code === 'KeyR' && xmas && player.mode !== 'drive') {
    if (player.mode === 'sleigh') player.dismount();
    else if (player.mount(xmas.sleigh,winter?.onRoof())) {
      sleighSince = env.uTime.value;
      if (!xmas.gifts.running) xmas.gifts.begin(player.colliders, player.ride.pos);
    }
  }
  if (code === 'KeyX') dropGift();
  if (code === 'KeyE') {
    if (player.mode === 'drive') leaveCar();
    else if (player.mode === 'walk') {
      enterCar();
      if (player.mode === 'drive') audio.door();
      else toast(L('走近一辆停靠的车，面向车门再试。','Move closer to a parked car and face its door.'));
    }
  }
  if (code === 'KeyT') {
    lightAtDusk=false;
    nightTarget=nightTarget?0:1;
  }
  if (code === 'KeyH') document.body.classList.toggle('no-hud');
}
function keyOff(code, e) {
  player?.keys.delete(code);
  if (player?.active) winter?.keyUp?.(code, e);
}
window.addEventListener('keyup', e => keyOff(e.code, e));
window.addEventListener('blur', releaseControls);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
let touch;

// ---------------------------------------------------------------- presents (xmas.js: giftRun)
const toastBox = $('toast');
let toastUntil = 0; // (in the game's own time, so that a capture stepped frame by frame shows it as long)
function toast(text, seconds = 2) {
  toastBox.textContent = text;
  toastBox.classList.add('show');
  toastUntil = env.uTime.value + seconds;
}
// A modal pauses the game clock. A counter notice can still have its full
// duration left when the atlas takes the player straight to another door.
toast.dismiss = text => {
  if (toastBox.textContent !== text) return;
  toastUntil = 0;
  toastBox.classList.remove('show');
};
const clockText = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function dropGift() {
  if (!xmas || !player.active || player.mode !== 'sleigh') return;
  if (xmas.gifts.drop(player.ride)) audio.toss();
}
// the fastest round so far, kept by the browser
let giftBest = fastest(0);
function giftEvent(e) {
  if (e.type === 'begin') {
    xmas.tour.begin();
    if(winter&&player.mode==='walk')return;
    if (useTouch && e.count) {
      toast(L(`点亮 ${e.count} 个烟囱，穿过金环可多得 ${xmas.tour.bonus} 秒。`,`Light ${e.count} chimneys. Gold rings add ${xmas.tour.bonus} seconds.`),3.7);
      return;
    }
    toast(e.count ? L(`第 ${e.round} 轮 · ${clockText(xmas.gifts.status().limit)} 内把礼物送进 ${e.count} 个亮着光柱的烟囱（按 X 投礼物）· 穿过金色光环：加速，再省 ${xmas.tour.bonus} 秒`, `Round ${e.round} · ${e.count} lit chimneys in ${clockText(xmas.gifts.status().limit)} (X drops a present) · a gold ring: a burst of speed and ${xmas.tour.bonus} s saved`) : L('这附近没有合适的屋顶，换个地方再上雪橇', 'No roofs to deliver to round here: take the sleigh somewhere else'), 7);
  } else if (e.type === 'ring') {
    // through a ring: seconds back, and the sight answers with fireworks
    xmas.gifts.bonus(e.bonus);
    audio.ring(e.complete);
    toast(e.complete ? L(`${e.name} · 点亮！省 ${e.bonus} 秒`, `${e.name} · lit!  −${e.bonus} s`) : L(`${e.name} · 省 ${e.bonus} 秒`, `${e.name} · −${e.bonus} s`), 1.8);
  }
  else if (e.type === 'delivered') {
    audio.chime(e.perfect);
    toast(e.perfect ? L('完美投递！', 'Perfect drop!') : L('送达！', 'Delivered!'), 1.5);
  } else if (e.type === 'missed') {
    audio.miss();
    toast(L(`没投中 · 少 ${e.cost} 秒`, `Missed · ${e.cost} s lost`), 1.5);
  } else if (e.type === 'tick') audio.tick(e.left <= 3);
  else if (e.type === 'lost') {
    xmas.tour.finish(e.x, e.z, false);
    audio.fail();
    toast(L(`时间到 · 送达 ${e.delivered} / ${e.total} · 马上再来一轮`, `Time is up · ${e.delivered} of ${e.total} delivered · another round in a moment`), 8);
  } else if (e.type === 'won') {
    // the whole city lights up from the last chimney
    audio.fanfare();
    xmas.tour.finish(TREE.x, TREE.z, true);
    nightTarget = 1;
    lightShow.burst(e.x, e.z);
    const {record, value} = recordTime(e.seconds, giftBest);
    giftBest = value;
    const stars = '★'.repeat(e.stars) + '☆'.repeat(3 - e.stars);
    toast(L(`全部送达！${stars} 用时 ${clockText(e.seconds)} · 完美投递 ${e.perfect} 次${record ? ' · 新纪录' : ''}`, `All delivered! ${stars} ${clockText(e.seconds)} · ${e.perfect} perfect${record ? ' · a new best' : ''}`), 10);
  }
}
const giftHud = { box: $('gifts'), count: $('g-count'), time: $('g-time'), near: $('g-near'), best: $('g-best') };
const ARROWS = '↑↗→↘↓↙←↖';
function updateGiftHud() {
  const on = !!xmas && player.mode === 'sleigh' && xmas.gifts.running;
  giftHud.box.hidden = !on;
  if (!on) return;
  const s = xmas.gifts.status(), ride = player.ride, near = xmas.gifts.nearest(ride.pos.x, ride.pos.z);
  giftHud.count.textContent = `${s.delivered} / ${s.total}`;
  // the time left (what the round took, once it is won)
  giftHud.time.textContent = clockText(s.won ? s.won.seconds : Math.ceil(s.left));
  giftHud.time.classList.toggle('low', !s.won && s.left <= 20);
  giftHud.time.previousElementSibling.textContent = s.won ? L('用时', 'Time taken') : L('剩余时间', 'Time left');
  giftHud.best.parentElement.hidden = !giftBest;
  if (giftBest) giftHud.best.textContent = clockText(giftBest);
  if (near) {
    // which way it is from where the camera looks, and whether a present let go now would find it
    const turn = Math.atan2(near.target.x - ride.pos.x, -(near.target.z - ride.pos.z)) - ride.camH;
    const {distance,climb,pending}=xmas.gifts.guidance(ride,near.target);
    const close=distance<xmas.gifts.reach;
    const reach=close && !climb && !pending;
    const arrow=ARROWS[((Math.round(turn / (Math.PI / 4)) % 8) + 8) % 8];
    giftHud.near.textContent = near.target.claimed ? L('投递中','On its way') :
      close && climb ? L('升高 ','Climb ')+Math.ceil(climb)+' m' :
      (reach ? (useTouch ? L('可投递','Drop now') : L('X 投礼物','X to drop'))+' · ' : arrow+' ')+distance.toFixed(0)+' m';
    giftHud.near.classList.toggle('go', reach);
  } else {
    giftHud.near.textContent = s.lost ? L('再来一轮', 'Another round') : L('下一轮马上开始', 'Next round in a moment');
    giftHud.near.classList.remove('go');
  }
}

// ---------------------------------------------------------------- HUD
const prompt = $('prompt');
const hudDest = { row: $('row-dest'), text: $('s-dest') };
const hud = { mode: $('s-mode'), pos: $('s-pos'), alt: $('s-alt'), speed: $('s-speed'), place: $('s-place'), fps: $('s-fps') };
function nearestPlace(x, z) {
  let best = null, bd = 150 * 150;
  for (const p of city.places) {
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}
function updateHud(fps) {
  const m = city.meta;
  const lat = m.lat0 - player.pos.z / m.mz, lon = m.lon0 + player.pos.x / m.mx;
  hud.mode.textContent = player.mode === 'drive' ? L('驾驶', 'Driving') : player.mode === 'sleigh' ? L('雪橇', 'Sleigh') : player.mode === 'fly' ? L('飞行', 'Flying') : player.onGround ? L('步行', 'On foot') : L('下落中', 'Falling');
  const canEnter = player.mode === 'walk' && !player.cycling && player.active && carInReach();
  const canExit = player.mode === 'drive' && player.speed < 3;
  const rideTip = player.mode === 'sleigh' && env.uTime.value - sleighSince < (useTouch?4.5:9);
  const tip = canEnter ? (useTouch ? L('轻点「上车」驾驶', 'Tap Drive to get in') : L('按 E 上车','E to get in')) :
    canExit ? (useTouch ? L('停车后可下车','Tap Exit to get out') : L('按 E 下车','E to get out')) :
    rideTip ? (useTouch ? L('滑动转向，箭头升降。靠近烟囱后轻点「投递」。','Drag to steer, use ↑ ↓ for height. Tap Drop above a chimney.') :
      L('鼠标转向 · W/S 快慢 · Shift 冲刺 · 空格/Q 升降 · X 投礼物 · R 下雪橇', 'Mouse steers · W/S speed · Shift sprint · Space/Q up, down · X drop · R dismount')) : '';
  prompt.textContent = tip;
  prompt.classList.toggle('show', !!tip);
  hud.pos.textContent = `${lat.toFixed(5)}°N  ${Math.abs(lon).toFixed(5)}°W`;
  hud.alt.textContent = `${player.mode === 'drive' ? 0 : Math.max(0, player.mode === 'sleigh' ? player.ride.pos.y : player.pos.y - (player.mode === 'walk' ? 1.7 : 0)).toFixed(0)} m`;
  hud.speed.textContent = `${(player.speed * 3.6).toFixed(0)} km/h`;
  const place = nearestPlace(player.pos.x, player.pos.z);
  hud.place.textContent = place ? place.n : '—';
  updateGiftHud();
  hud.fps.textContent = `${fps.toFixed(0)} fps` + (post.scale < 0.995 ? L(' · 画面 ', ' · picture ') + `${(post.scale * 100).toFixed(0)}%` : '');
}

// ---------------------------------------------------------------- loop
const clock = new THREE.Clock();
let xmas = null; // the Christmas edition (xmas.js)
let street = null; // what stands on the pavements (street.js)
let carry = null; // last parcel of the evening (carry.js)
let night = 0, hudTimer = 0, frames = 0, fpsTime = 0, fps = 60;
const look = new THREE.Vector3(), filmed = new THREE.Vector3(), sunFocus = new THREE.Vector3();
// Day (0) or night (1): read it with no argument, or switch at once, without the usual dusk.
function nightNow(v) {
  if (v === undefined) return nightTarget;
  night = nightTarget = v ? 1 : 0;
  setNight(night);
  if (world) world.lights.visible = night > 0.02;
  return night;
}
// Holds the frame rate on slower graphics cards by giving up picture quality a step at a time: first
// fewer samples per pixel on edges, then drawing the scene smaller than the window (post.js enlarges it).
// It climbs back when there is time to spare, and waits longer before trying a step that just failed.
const quality = {
  steps: [[4, 1], [2, 1], [2, 0.88], [2, 0.78], [2, 0.69], [2, 0.61], [2, 0.54], [2, 0.48]], // [samples, scale]
  step: 0,
  times: [],
  calm: 0, // seconds of smooth running at this step
  patience: 4, // seconds of smooth running before trying one step up
  tried: -1, // the step last climbed to, while it is still on trial
  wait: 0, // frames to ignore after a change
  // a window with very many pixels starts smaller: more than this many are never drawn
  cap: () => Math.min(1, Math.sqrt(3.2e6 / Math.max(1, renderer.getDrawingBufferSize(drawn).x * drawn.y))),
  apply() {
    const [samples, scale] = this.steps[this.step];
    post.samples = samples;
    post.scale = Math.round(scale * this.cap() * 100) / 100;
    scaleLights();
    this.times.length = 0;
    this.wait = 4;
  },
  // ms: how long the last frame took, as the screen saw it
  ride: new RideResolution(),
  riding: false,
  flight: new FlightResolution(),
  flying: false,
  frame(ms) {
    const riding = !!(player?.active && player.cycling);
    const flying = skyIndex>=0 && player?.mode==='fly';
    if (this.riding !== riding || this.flying !== flying) {
      this.riding = riding;
      this.flying = flying;
      this.flight.reset();
      this.times.length = 0;
      this.ride.reset();
      this.calm = 0;
      this.tried = -1;
    }
    if (this.wait > 0) return this.wait--;
    this.times.push(ms);
    if (this.times.length < 30) return;
    const sorted = this.times.slice().sort((x, y) => x - y), typical = sorted[15];
    this.times.length = 0;
    if (riding || flying) {
      const next = (riding ? this.ride : this.flight).sample(this.step, sorted, this.steps.length - 1);
      if (next !== this.step) {
        this.step = next;
        this.apply();
      }
      return;
    }
    const seconds = (typical * 30) / 1000;
    if (typical > 21.5 && this.step < this.steps.length - 1) {
      // under about 47 frames a second: one step down (two if far under)
      if (this.tried === this.step) this.patience = Math.min(this.patience * 2, 60);
      this.step = Math.min(this.step + (typical > 30 ? 2 : 1), this.steps.length - 1);
      this.tried = -1;
      this.calm = 0;
      this.apply();
    } else if (typical < 17.6) {
      this.calm += seconds;
      if (this.calm > 2) this.tried = -1; // the step climbed to has held
      if (this.calm > this.patience && this.step > 0) {
        this.step--;
        this.tried = this.step;
        this.calm = 0;
        this.apply();
      }
    } else this.calm = 0;
  },
};
function frame() {
  requestAnimationFrame(frame);
  const elapsed = clock.getDelta(), dt = Math.min(elapsed, 0.05);
  if (failed || paused || nav?.searching) return;
  if (recorder && recorder.busy) return; // the recorder steps and draws the game itself
  // (a long gap is the tab coming back or the city loading, not a slow frame)
  if (world && elapsed < 0.25 && !document.hidden) quality.frame(elapsed * 1000);
  tick(dt);
  post.render();
  if (post.enabled && glide.active && glide.route==='waterfront' && player?.active && glide.shot<2) {
    prepareFlight??=approach({scene,camera,post,trees,street,parks});
    prepareFlight(glide);
  } else prepareFlight=null;
  island?.locals.afterFrame(renderer.domElement,camera,post.portrait);
  island?.spray?.afterFrame(post.portrait);
}
// Advance everything by dt. With a pose ({ pos, quat, fov }, as director.bake() gives them) the camera is
// put there instead of following the player: that is how a recording drives the game. fine: this is one
// of many small steps within a frame (a recording's motion blur), so only what moves needs doing.
function tick(dt, pose, fine = false) {
  env.uTime.value += dt;
  skyline?.ferries?.update(env.uTime.value,camera.position);
  if (xmas) {
    xmas.update(dt);
    player?.colliders.contacts.move();
  }

  if (night !== nightTarget) {
    night += Math.sign(nightTarget - night) * dt / 1.6;
    night = Math.max(0, Math.min(1, night));
    const e = night * night * (3 - 2 * night);
    setNight(e);
    if (world) world.lights.visible = e > 0.02;
  }

  if (player) {
    const live=!pose&&!directorUI?.open&&!recorder?.busy;
    const panorama=skyIndex>=0&&player.mode==='fly';
    const course=(!pose&&!directorUI?.open&&glide.active)?glide.tick(player,dt):null;
    if(course){
      skyLens=course;
      if(lightAtDusk&&glide.shot===3&&glide.time>=1.5){
        nightTarget=1;
        lightAtDusk=false;
      }
    }
    if(live||course)fitSky(panorama?skyLens:null);
    fitBars(live&&player.cycling&&!player.thirdPerson);
    const near=(player.mode==='walk'||player.mode==='drive') ? .106 : .4;
    if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix();}
    // A complete tap can fit between two frames on a busy device. Keep it
    // through both the physics step and the street encounter that observes it.
    const tap = queuedJump && !player.cycling && player.mode === 'walk' && !player.keys.has('Space');
    queuedJump = false;
    if (tap) player.keys.add('Space');
    rooms?.update(dt,camera.position);
    if(!course)player.update(dt);
    if (toastUntil && env.uTime.value > toastUntil) {
      toastUntil = 0;
      toastBox.classList.remove('show');
    }
    if (xmas) {
      const riding = player.mode === 'sleigh';
      for (const e of xmas.gifts.update(dt, riding)) giftEvent(e);
      for (const e of xmas.tour.update(dt, riding && xmas.gifts.running ? player.ride : null)) giftEvent(e);
      // the team's bells, a beat with its gallop
      if (riding) bellTime -= dt;
      if (riding && !fine && bellTime <= 0) {
        bellTime = 0.42 - Math.min(player.speed, 170) * 0.0012;
        audio.jingle();
      }
      nav.marks = riding ? [...xmas.gifts.waiting(), ...xmas.tour.waiting()] : null;
    }
    // while a shot plays the director owns the camera, and the city's life gathers around what it sees
    let eye = null;
    if (pose) {
      camera.position.fromArray(pose.pos);
      camera.quaternion.fromArray(pose.quat);
      if (camera.fov !== pose.fov) {
        camera.fov = pose.fov;
        camera.updateProjectionMatrix();
        scaleLights();
      }
      camera.updateMatrixWorld();
      // ... around the ground the picture looks at, which from high up is far from the camera
      camera.getWorldDirection(look);
      const reach = Math.min(look.y < -0.02 ? camera.position.y / -look.y : Infinity, 450 + camera.position.y);
      eye = filmed.set(camera.position.x + look.x * reach, camera.position.y, camera.position.z + look.z * reach);
    } else if (directorUI.update(dt)) eye = camera.position;
    else if(!player.cycling)winter?.opening();
    winter?.update(dt);
    if(xmas?.sleigh.rig)xmas.sleigh.rig.visible=camera.position.distanceToSquared(xmas.sleigh.rig.position)<1200**2;
    icons?.update(camera.position);
    prow?.update(camera.position,(player.active&&!eye)||pose?dt:0);
    circle?.update(camera.position,(player.active&&!eye)||pose?dt:0);
    parkArch?.update(camera.position,(player.active&&!eye)||pose?dt:0);
    concourse?.update(camera.position,(player.active&&!eye)||pose?dt:0);
    shed?.update(camera.position,(player.active&&!eye)||pose?dt:0);
    parkDetail?.(camera);
    relight?.(camera.position);
    skyline?.update(camera.position,dt);
    windfall?.(camera.position,rooms?.inside);
    if(!fine)island?.update(dt,!!eye);
    encounters?.update(dt, !!eye || !!pose || recorder?.busy || directorUI?.open ||
      winter?.inShop || rooms?.inside || document.body.classList.contains('winter-finale'));
    if (tap) player.keys.delete('Space');
    touch?.update();
    sky.position.copy(camera.position);

    // traffic lives around the player (or the car they are in), and gives way to cars the player has used
    const v = player.vehicle;
    // Keep low limbs out of the chase camera without moving either a
    // tree collider or the rider. The first-person view stays untouched.
    const chase=env.uTreeTarget.value;
    if(v&&!eye)chase.set(v.x,(v.y||0)+.94,v.z,1.19);
    else if(player.cycling&&player.thirdPerson&&!eye)
      chase.set(player.pos.x,player.pos.y-.58,player.pos.z,.59);
    else chase.w=0;
    if (v) applyShoves();
    for (const c of loose) if (c !== v && (c.vx || c.vz)) {
      c.update(dt, COAST, player.colliders, [], city.meta.bounds, player.surfaces);
      if (Math.abs(c.vx) + Math.abs(c.vz) < 0.05) c.vx = c.vz = 0;
    }
    // traffic gives way to cars the player has used, and to the player on foot
    // passers-by need to know about moving cars (to wait at the kerb)...
    movers.length = 0;
    for (const c of traffic.cars) movers.push(c);
    const delivery=island?.messenger.mover;
    if(delivery)movers.push(delivery);
    if (v) {
      myCar.x = v.x; myCar.y = v.y; myCar.z = v.z; myCar.h = v.h; myCar.v = Math.abs(v.speed);
      movers.push(myCar);
    }
    pedFocus.x = eye ? eye.x : v ? v.x : player.pos.x;
    pedFocus.z = eye ? eye.z : v ? v.z : player.pos.z;
    pedFocus.y = eye ? eye.y : v ? v.y : player.flying ? player.pos.y : player.pos.y - 1.7;
    if(!eye&&skyline&&player.mode==='fly'&&camera.position.y>60){
      flightStreet(camera.position,camera.getWorldDirection(look),pedFocus);
      if(movedSky)traffic.arrive(pedFocus);
    }
    movedSky=false;
    peds.update(dt, pedFocus, movers);
    // ...and traffic gives way to cars the player has used, the player on foot, and anyone on a crossing
    yieldTo.length = 0;
    if(delivery)yieldTo.push(delivery);
    for (const c of loose) yieldTo.push(c);
    if (player.mode === 'walk') {
      myFeet.x = player.pos.x; myFeet.y = player.pos.y - 1.7; myFeet.z = player.pos.z;
      yieldTo.push(myFeet);
      if(player.cycling)yieldTo.push(...player.cycle.wheels);
    }
    for (const p of peds.people) if (p.crossing) yieldTo.push(p);
    if(player.visitors)for(const p of player.visitors)if(p.crossing)yieldTo.push(p);
    traffic.clock=env.uTime.value;
    const roadFocus=player.mode==='fly'?pedFocus:v?{x:v.x,y:0,z:v.z}:player.pos;
    traffic.update(dt, eye||roadFocus, yieldTo,player.cycling?player:null);
    // driving into someone knocks them down
    if (v && Math.abs(v.speed) > 3) {
      const sn = Math.sin(v.h), cs = Math.cos(v.h), reach = (v.radius + 0.35) ** 2;
      for (const p of peds.people) {
        if (p.state === 'down' || Math.abs(p.y - v.y) > 2) continue;
        const dx = p.x - v.x, dz = p.z - v.z;
        if (dx * dx + dz * dz > 25) continue;
        const off = v.len * 0.27;
        if ((dx - sn * off) ** 2 + (dz + cs * off) ** 2 < reach || (dx + sn * off) ** 2 + (dz - cs * off) ** 2 < reach) {
          peds.knock(p, v.vx, v.vz);
          audio.impact(4);
        }
      }
    }
    if (!fine) {
      cars.updateParked(camera.position);
      world.focus(camera.position);
    }
    let visible=null;
    if(!fine&&camera.position.y<90){
      camera.updateMatrixWorld(true);
      frameBounds.setFromProjectionMatrix(projView.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      visible=inView;
    }
    cars.drawDynamic(loose.length ? traffic.cars.concat(loose) : traffic.cars, camera.position, env.uNight.value,visible);
    if (!fine) {
      const guided = player.cycling || !!nav.dest || nav.arrived > 0 || !!encounters?.tracked;
      const autoMap = useTouch||panorama ? !!nav.dest || nav.arrived > 0 : !winter || player.mode !== 'walk' || guided;
      document.body.classList.toggle('sky-flight',panorama);
      document.body.classList.toggle('sky-cruise',panorama&&glide.active);
      if(panorama&&glide.active&&!document.body.classList.contains('no-hud'))
        $('sky-progress').style.transform='scaleX('+glide.progress.toFixed(4)+')';
      const mapVisible = (showMap ?? autoMap) && !nav.searching && !document.body.classList.contains('winter-finale');
      document.body.classList.toggle('show-map', mapVisible);
      nav.update(dt, v || player.pos, v ? player.camH + player.orbit : player.yaw, player.flying ? player.pos.y : 0, !!v, hudDest, mapVisible, player.mode);
      trees.update(camera.position);
      xmas?.treeLights.userData.focus(camera.position);
      if (street) street.update(camera.position,course?glide.ahead:null,!!course);
      parks?.(camera.position);
    }
    study?.update(camera.position);
    blocks?.update(camera.position, dt);
    lightShow.update(dt, camera.position);
    crowd.length = 0;
    if (player.visibleFigure) crowd.push(player.visibleFigure);
    if (carry) carry.update(player.visibleFigure);
    for (const p of peds.people) crowd.push(p);
    if(player.visitors)crowd.push(...player.visitors);
    market?.update(camera.position,crowd,study.enabled);
    people.draw(crowd, dt, camera.position,visible);
    if(island?.locals.extras.length)crowd.push(...island.locals.extras);
    contact?.update(camera.position,crowd,visible);
    if (!fine) {
      // The reflection pass samples the same comparison texture as the
      // main camera. Allocate and update that shadow target before either.
      // A lifted follow camera can be several kilometres away from a
      // stationary rider. Move only the sun coverage, never simulation.
      let subject=eye||player.vehicle||player.pos;
      let altitude=eye?eye.y:player.flying?player.pos.y:0;
      if(camera.position.y>35){
        camera.getWorldDirection(look);
        altitude=camera.position.y;
        const reach=Math.min(altitude/Math.max(.08,-look.y),altitude*1.1+340);
        subject=sunFocus.copy(camera.position).addScaledVector(look,reach);
      }
      shadow.update(subject,altitude,env.uNight.value,player.cycling ? player.cycle.rig : null,island?.locals.live);
      if(skyline&&env.uChart.value){
        skyline.mirror??=waterReturn(city,scene,skyline.ferries,player.colliders.water);
        skyline.mirror.update(renderer,camera);
      }
      study?.mirror(camera);
    }
    // sound follows what the player is doing
    if (v && v.impact > 1.5 && env.uTime.value - lastThud > 0.18) {
      lastThud = env.uTime.value;
      audio.impact(v.impact);
    }
    if (!fine) {
      audio.update(dt, {
        mode: player.cycling ? 'cycle' : player.mode === 'sleigh' ? 'fly' : player.mode,
        speed: player.speed,
        altitude: v ? v.y : player.flying ? player.pos.y : Math.max(0, player.pos.y - 1.7),
        onGround: player.onGround,
        throttle: v && player.active ? (player.key('KeyW') || player.key('ArrowUp') ? 1 : 0) - (player.key('KeyS') || player.key('ArrowDown') ? 1 : 0) : 0,
        boost: player.active && (player.key('ShiftLeft') || player.key('ShiftRight')),
        handbrake: player.cycling ? player.cycle.brake : !!v && player.active && player.key('Space'),
        slip: v ? Math.abs(v.vx * Math.cos(v.h) + v.vz * Math.sin(v.h)) : 0,
        night: env.uNight.value,
      });
    }

    if (!fine) frames++; // (the in-between steps of a frame exposed over time are not frames)
    fpsTime += dt;
    hudTimer += dt;
    if (fpsTime >= 0.5) {
      fps = frames / fpsTime;
      frames = 0;
      fpsTime = 0;
    }
    if (hudTimer >= 0.2) {
      hudTimer = 0;
      updateHud(fps);
    }
  }
}

// ---------------------------------------------------------------- boot
async function boot() {
  overlayText.textContent = L('下载城市数据…', 'Fetching the city…');
  city=await loadCity(import.meta.env?.BASE_URL ?? '/',new URLSearchParams(location.search).get('island')!=='0');
  if(city.island){
    skyline=addHorizon(scene,city,entry==='fly');
    skyline.tour=glide;
  }
  omitBridgeTowers(city);
  shareFronts(city.buildings);
  $('area').textContent = city.meta.name;

  overlayText.textContent = L('安放地标…', 'Setting down the landmarks…');
  const landmarks = placeLandmarks(scene, city, await loadLandmarkModels(undefined, (done, total) => {
    overlayText.textContent = L(`安放地标 ${done} / ${total}`, `Placing landmarks ${done} / ${total}`);
  },city));
  prow=landmarks.prow;
  circle=landmarks.circle;
  shed=landmarks.shed;
  parkArch=landmarks.parkArch;
  concourse=landmarks.concourse;
  const shoreline=city.island?waterfront(city):null;
  const streetStart=city.island&&winterMode?(villageEntry?perry:TREE):null;
  world = await buildCity(city, scene, (msg) => (overlayText.textContent = msg), landmarks, shoreline, streetStart);
  const stage = stageWindows(world.shopFronts);
  {
    // what lights the streets at night: every street lamp, and the screens of Times Square
    const lit = [], at = world.lights.geometry.attributes.position, rnd = (i, k) => Math.abs(Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1;
    for (let i = 0; i < at.count; i++) {
      const cool = rnd(i, 1) < 0.25; // most are warm; some newer, whiter ones
      if (at.getY(i) < 6) lit.push(at.getX(i), at.getZ(i), 7, 1.1, 0.86, 0.56); // a path lamp: lower, and its pool smaller
      else lit.push(at.getX(i), at.getZ(i), 13, ...(cool ? [1.25, 1.3, 1.28] : [1.55, 1.18, 0.76]));
    }
    // (the same stretch of Broadway and Seventh Avenue that tools/build-city.mjs gives screens to)
    const a = [-235, 70], b = [-35, -395], steps = 34;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, side = (rnd(i, 2) - 0.5) * 56, len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const x = a[0] + (b[0] - a[0]) * t - ((b[1] - a[1]) / len) * side, z = a[1] + (b[1] - a[1]) * t + ((b[0] - a[0]) / len) * side;
      const hue = rnd(i, 3) * 6, c = [0, 4, 2].map((k) => 0.45 + 0.55 * Math.min(Math.max(Math.abs(((hue + k) % 6) - 3) - 1, 0), 1));
      lit.push(x, z, 20, c[0] * 0.3, c[1] * 0.3, c[2] * 0.3);
    }
    lit.push(...xmasStreetLights());
    if(city.island){
      relight=localLightMap(renderer,lit);relight({x:0,z:0});
    }else bakeStreetLight(renderer, city.meta.bounds, lit);
  }
  const bridges = addBridgeStructures(scene, city); // piers under raised roads, and the Queensboro truss
  overlayText.textContent = L('种树…', 'Planting trees…');
  city.trees = clearGardens(city.trees); // (Christmas: the Channel Gardens stand open)
  trees = new Trees(scene, city.trees);
  const treeModels = await trees.loadModels(undefined,canopyMaps);
  trees.build();
  overlayText.textContent = L('计算碰撞…', 'Working out what is solid…');
  await new Promise((r) => setTimeout(r));
  const colliders = new Colliders(streetBodies(city.buildings,prow,circle,shed,parkArch,concourse));
  const contacts=colliders.contacts=new SolidField();
  if(city.island){
    guardLandmarks(city,landmarks,colliders);
    icons=addIslandIcons({scene,contacts,quarter:city.island.trade});
    parkDetail=parkRails(scene,contacts,world.parkEdges,city.roads);
    colliders.venues=city.island.grid;
    colliders.water=shoreline;
  }
  for(let i=0;i<trees.count;i++){
    const h=trees.heights[i];
    if(h>0)contacts.post('tree trunk',city.trees[i*3],0,city.trees[i*3+1],Math.min(.39,Math.max(.09,h*.022)),h*.67);
  }
  // (the landmark models as they really stand, for the sleigh: their spires and domes are not in the prisms)
  const tops = new Tops(), topsBegan = performance.now();
  for (const shape of landmarks.shapes) tops.add(shape);
  tops.took = performance.now() - topsBegan;
  colliders.tops = tops;
  overlayText.textContent = L('布置屋顶…', 'Fitting out the roofs…');
  await new Promise((r) => setTimeout(r));
  const roofs = addRoofDetails(scene, city.buildings, colliders, landmarks);
  world.focus = cityFocus(scene);
  if(city.island)scene.userData.streetWindow=streetWindow(scene,city,colliders);
  if(city.island){
    const banks=city.island.banks.filter(b=>!towerFootprint(b));
    skyline.attach(colliders,banks,
      ()=>buildingsMesh(banks.filter(b=>!isVent(b)),buildingMaterial()),trees,world.lights.material.uniforms.uScale);
    bridges.spans=addSpans(scene,contacts,banks.some(isVent));
    skyline.ferries=addFerries(scene,contacts);
    bridges.spans.lights.material.uniforms.uScale=world.lights.material.uniforms.uScale;
  }
  else addSurroundings(scene, city);
  overlayText.textContent = L('停车、发车…', 'Parking cars, starting traffic…');
  await new Promise((r) => setTimeout(r));
  const graph = new RoadGraph(city.roads);
  if(new URLSearchParams(location.search).get('detail')!=='0')wireCrossing(graph);
  cars = new Cars(scene, {colliders, trees});
  const models = await cars.loadModels();
  const parked=parkCars(graph,models);
  cars.buildParked(parkArch?parked.filter(car=>!atBend(car)):parked);
  traffic = new Traffic(graph, models);
  shadow = new SunShadow(renderer, scene, trees);
  people = new People(scene);
  overlayText.textContent = L('准备行人动作…', 'Preparing the pedestrians…');
  await new Promise((r) => setTimeout(r));
  const characters = await people.loadModels();
  peds = new Pedestrians(city.roads, { count: 220, radius: 170, kinds: people.kinds });
  lightShow = new LightShow(scene, colliders);
  lightShow.onBurst = (x, z) => audio.burst(Math.hypot(x - camera.position.x, z - camera.position.z));
  nav = new Nav(city, graph, scene);
  // typing in the search box must not fly the player around; closing it drops straight back into the game
  let searchMute = false;
  nav.onOpen = () => {
    releaseControls();
    player.active = false;
    touch?.update();
    searchMute = audio.muted;
    audio.setMuted(true);
    document.exitPointerLock?.();
  };
  nav.onClose = () => {
    clock.getDelta();
    audio.setMuted(searchMute);
    showMap = null;
    start();
  };

  overlayText.textContent = L('挂彩灯、套驯鹿…', 'Hanging the lights, harnessing the reindeer…');
  await new Promise((r) => setTimeout(r));
  xmas = await createXmas({ scene, city, trees, bridge: bridges.queensboro });
  finishModels();
  overlayText.textContent = L('布置街道…', 'Dressing the streets…');
  await new Promise((r) => setTimeout(r));
  const originalObstacles = xmas.obstacles();
  contacts.install(xmas.scenery,xmas.gifts.targets);
  peds.setObstacles(originalObstacles); // people on foot walk round the Christmas pieces
  // (?street=0 leaves the pavements bare, as they were: for before-and-after pictures)
  if (new URLSearchParams(location.search).get('street') !== '0') street = createStreet({ scene, city, colliders, lamps: world.lamps, obstacles: originalObstacles });
  delete world.lamps.poleFree; // release the construction-time reservations
  carry = createCarry(scene,xmas.props);

  const p = new Player(camera, colliders, city.meta.spawn, city.meta.bounds);
  p.solids = solidsAround;
  peds.world = colliders;
  peds.walker = p;
  const localParked=[];
  p.nearVehicles=(x,z,y,range=8)=>{
    if(y<4)cars.parkedNear(x,z,range,localParked); else localParked.length=0;
    for(const c of loose)if((c.x-x)**2+(c.z-z)**2<range*range)localParked.push(c);
    if(y<5||p.cycling)for(const c of traffic.cars)if((c.x-x)**2+(c.z-z)**2<range*range)localParked.push(c);
    return localParked;
  };
  p.carTypes=cars.sizes;
  p.tops = tops;
  p.surfaces = new Surfaces(city.roads);
  // Preserve links to the original Christmas tree and the aerial start.
  if (entry === 'xmas') {
    const [sx, , sz] = grid(53.5, 0.2, 0), yaw = Math.atan2(TREE.x - sx, -(TREE.z - sz));
    p.mode = 'walk';
    p.pos.set(sx, colliders.floor(sx, sz, 1e5) + 1.7, sz);
    p.yaw = p.figure.h = yaw;
    p.pitch = 0.1;
    nightNow(1);
  }
  p.update(0);
  const director = new Director(camera);
  recorder = createRecorder({ renderer, scene, camera, tick, viewport, night: nightNow, lightShow, post, xmas, player: () => player });
  // record a shot: silent, and with the player's own controls switched off while it runs
  const record = async (source, index, options) => {
    const muted = audio.muted, active = p.active;
    audio.setMuted(true);
    p.active = false;
    p.keys.clear();
    try {
      return await recorder.record(source, index, options);
    } finally {
      audio.setMuted(muted);
      p.active = active;
    }
  };
  directorUI = createDirectorUI({
    director, camera, player: p,
    extras: [['KeyZ', 'Z', '录制当前镜头成视频', () => record(director.toJSON(), director.current).catch((err) => console.error(err))]],
  });
  overlayText.textContent = L('绘制第一帧…', 'Drawing the first frame…');
  await new Promise((r) => setTimeout(r));
  player = p;
  resize();

  const planOnly=!!(villageEntry&&rideStart&&city.island);
  study = districtStudy({scene, city, xmas, camera, player, peds, originalObstacles, stage, facades: world.shopFronts, faces:world.avenueFaces, renderer, cars, traffic, loose,people,planOnly});
  if(winterMode){
    overlayText.textContent=planOnly?L('准备西村骑行…','Getting the Village ready…'):L('正在点亮西 50 街…','Lighting West 50th Street…');
    const [route] = await Promise.all([winterRoute, planOnly?null:study.prepare()]);
    if (!planOnly&&(!study.avenue.mesh || !study.street.mesh || !study.roof.mesh)) {
      throw new Error(L('街区资源没有下载完整，请重新加载或选择自由飞行。', 'District assets are missing. Retry or choose Free flight.'));
    }
    nightNow(1);
    winter = route.winterTour({player, study, scene, camera, toast, xmas, audio, leaveCar,
      placePlayer:!planOnly,showOpening:!city.island||(!rideStart&&!shopEntry)});
  }
  nav.places = city.places.concat(districtPlaces(winter ? study.shops : []));
  album = souvenirAlbum({
    landmarks:city.landmarks, icons:city.island?iconSites:[], source:canvas, post, nav, player,
    leave:start,
    follow:place=>{
      document.body.classList.remove('no-hud');
      showMap=null;
      nav.setDestination(place);
    }
  });
  nav.onPhoto = site => toast(useTouch
    ? L('已到达'+site.zh+'，从 ••• 选择「拍明信片」。','At '+site.n+'. Choose Photo album in •••.')
    : L('已到达'+site.zh+'，按 P 留影。','At '+site.n+'. Press P to take a photo.'),4);
  market = winterMarket({scene,xmas,contacts});
  blocks = cityBlocks({scene, city, trees, player, world, study, camera, xmas, renderer, street, peds});
  encounters = streetEncounters({scene, city, player, study, xmas, camera, world,
    traffic, peds, toast, lightShow, graph, nav, audio, winter});
  const cycle=installCycle({player,scene,people,audio,env,city,peds,props:xmas.props});
  contact=streetContacts({scene,cars,traffic,loose,player,study});
  if(city.island){
    rooms=roomStream({scene,city,contacts,player,xmas,study});
    windfall=leafFall(scene,trees,city,player);
    if(street)parks=parkTrail({scene,city,player,env});
    cycle.door=rooms.atDoor;cycle.water=colliders.water;
  }
  island=islandGame({player,prow,circle,shed,parkArch,concourse,people,city,scene,study,blocks,street,graph,rooms,icons,nav,winter,encounters,peds,traffic,cars,loose,xmas,
    cycle,env,leaveCar,audio,toast,releaseControls,pause:()=>pause(false),start,nightNow,useTouch});
  if (useTouch) {
    const {touchInput} = await touchModule;
    touch = touchInput({player,winter,encounters,canvas,down:command,up:keyOff,island});
  }
  browseStart=shopEntrance(island,shopEntry,new URLSearchParams(location.search),EN,useTouch);
  if(rideStart&&city.island){
    if(document.body.dataset.ride!=='park'||!island.park()){
      const params=new URLSearchParams(location.search);
      const cinema=params.get('show')==='wall'&&island.cinema()||
        params.get('show')==='train'&&island.express()||
        params.get('show')==='coffee'&&island.matinee()||
        params.get('show')==='concourse'&&island.arcade()||
        params.get('show')==='arch'&&island.underpass()||
        params.get('show')==='shed'&&island.gallery()||
        params.get('show')==='spray'&&island.splash(island.spray?.stops.has(params.get('district'))?params.get('district'):undefined)||
        params.get('show')==='sail'&&island.regatta()||
        params.get('show')==='hour'&&island.hour();
      const news=!cinema&&params.get('news')==='1'&&island.kiosk();
      if(!cinema&&!news&&(params.get('post')!=='1'||!island.post())){
        island.perry();
        const key=params.get('neighbour');
        const stop=key&&island.locals.list.find(s=>s.key===key);
        if(stop)island.meet(stop);
      }
    }
  }
  if(entry==='fly'&&skyline){
    const query=new URLSearchParams(location.search);
    const tour=query.get('tour')==='1';
    skyIndex=overlooks.findIndex(spot=>spot.id===query.get('sky'));
    if(skyIndex<0&&tour)skyIndex=0;
    if(placeOverlook(player,overlooks[skyIndex])){
      island.weather(false,true);
      nightNow(query.get('time')==='night'?1:0);
      chooseSky(skyIndex);
      if(tour){
        lightAtDusk=query.get('time')==='cycle';
        glide.start(player,skyIndex);
      }
      if(skyline.stats.state==='ready')skyline.update(p.pos,1);
    }
  }
  // Start drawing once the scene is assembled, not behind the opaque loading card.
  frame();
  const s = world.stats;
  $('counts').textContent = L(`${s.buildings.toLocaleString()} 栋楼 · ${s.roads.toLocaleString()} 段路 · ${s.trees.toLocaleString()} 棵树 · ${cars.parkedCount.toLocaleString()} 辆停着的车`, `${s.buildings.toLocaleString()} buildings · ${s.roads.toLocaleString()} road segments · ${s.trees.toLocaleString()} trees · ${cars.parkedCount.toLocaleString()} parked cars`);
  if((rideStart||shopEntry)&&!city.island){
    rideStart=false;
    delete document.body.dataset.ride;
    delete document.body.dataset.shop;
    $('district-name').textContent='MANHATTAN   /   WEST 50TH';
    overlayTitle.textContent=L('西 50 街','West 50th Street');
    document.querySelector('.quarter-script').textContent=L(
      '全岛地图未载入。你可以先在中城骑行，或刷新页面重试。',
      'The island map did not load. Ride in Midtown or reload to try again.');
    if(!useTouch)document.querySelector('.quarter-help').textContent=L(
      'W A S D 移动　B 骑行　Q 柜台互动　Esc 暂停',
      'W A S D  Move　B  Ride　Q  Shop counter　Esc  Pause');
  }
  overlayText.textContent = browseStart?L('选一家店','Choose a shop'):
    shopEntry&&city.island?L('到店门口','Start at the door'):
    rideStart&&document.body.dataset.ride==='post'&&island.route.active?L('领取三份早报','Pick up the papers'):
    rideStart&&document.body.dataset.ride==='concourse'&&concourse?L('骑进柱廊','Ride the arcade'):
    rideStart&&document.body.dataset.ride==='arch'&&parkArch?L('骑到钟楼下','Ride to the arches'):
    rideStart&&document.body.dataset.ride==='shed'&&shed?L('去艺术中心','Ride to The Shed'):
    rideStart&&document.body.dataset.ride==='spray'&&island.spray?L('去街角玩水','Ride through the spray'):
    rideStart&&document.body.dataset.ride==='sail'&&island.sail?L('去喷泉边','Visit the fountain'):
    rideStart&&document.body.dataset.ride==='hour'&&island.clock?L('到橱窗前','Visit the clock'):
    rideStart?L('开始骑行','Start riding'):winter ? L('走上西 50 街','Enter West 50th') :
    entry === 'xmas' ? L('走进广场','Enter the gardens') :
    glide.active?L('开始空中环游','Start the flyover'):L('开始飞行','Start flying');
  // Start the optional delivery from the existing live Village. Keep the
  // regular ride and browser history intact, including the host return URL.
  if(villageEntry&&document.body.dataset.ride==='1'&&rideStart&&city.island&&blocks?.enabled){
    const papers=$('post-now');
    papers.hidden=false;
    papers.addEventListener('keydown',e=>{
      if(e.code==='Enter'||e.code==='Space')e.stopPropagation();
    });
    papers.addEventListener('click',e=>{
      e.stopPropagation();
      if(paused||player.active||nav?.searching||overlay.inert||!overlay.classList.contains('ready'))return;
      if(!island.post()){
        papers.textContent=L('再试一次','Try again');
        return;
      }
      papers.blur();
      start();
    });
  }
  overlayText.disabled = false;
  overlay.classList.add('ready');

  // handy for debugging from the console
  window.__game = { streaming, skyline, island, icons, rooms, cycle, Vehicle, study, winter, blocks, encounters, album, tops, xmas, street, THREE, renderer, scene, camera, player, env, world, city, cars, traffic, graph, nav, trees, roofs, audio, people, peds, characters, landmarks, bridges, lightShow, fireLight, loose, directorUI, director, recorder, record, post, models, treeModels, enterCar, setNight: (v) => (nightTarget = v ? 1 : 0) };
}

boot().catch((err) => {
  finishModels();
  console.error(err);
  cannotStart(L('加载失败', 'Loading failed'), String(err.message || err));
});

import * as T from 'three';
import {grid, toGrid} from '../xmas-circuit.js';
import {boxes, snowmen} from './encounters-route.js';

const gold = [1,.57,.13], white = [1,.9,.63], ice = [.25,.85,1], rose = [1,.25,.14];
const colours = [gold,white,ice,rose], turn = Math.PI*2;
const mast = grid(17,-1281,420);
const dipper = [[-5,2],[-3.6,1.8],[-2.3,1.25],[-.8,1.3],[1.6,2.15],[1.22,.48],[-.51,.18],[-.8,1.3]];

// A cut-paper bookmark. The darker inset keeps its silhouette against
// the bookshop's bright window and the lighter sky in daytime.
function bookmark() {
  const canvas = document.createElement('canvas');
  canvas.width = 96; canvas.height = 184;
  const ctx = canvas.getContext('2d');
  ctx.translate(48,1);
  function ribbon(w,h,top,colour) {
    ctx.fillStyle = colour; ctx.beginPath();
    ctx.moveTo(-w,top); ctx.lineTo(w,top); ctx.lineTo(w,h);
    ctx.lineTo(0,h-31); ctx.lineTo(-w,h); ctx.closePath(); ctx.fill();
  }
  ribbon(46,180,1,'#ffc65b');
  ribbon(39,166,8,'#783522');
  ribbon(36,160,12,'#bc5429');
  ctx.translate(0,69); ctx.fillStyle='#fff8cf'; ctx.beginPath();
  for(let i=0;i<8;i++) {
    const phase=turn*i/8, r=i%2 ? 9 : 29;
    ctx.lineTo(r*Math.sin(phase),-r*1.36*Math.cos(phase));
  }
  ctx.fill();
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const obj = new T.Sprite(new T.SpriteMaterial({map, depthWrite:false, toneMapped:false}));
  obj.name = 'Hart & Hill • gold bookmark';
  obj.scale.set(.36,.69,1);
  obj.visible = false;
  return obj;
}

// One depth-tested point cloud shared by all locations. Lights are transient,
// anchored in the world, and never added to the lists of physical obstacles.
export function discoveryLights(scene) {
  const geo = new T.BufferGeometry();
  const xyz = new T.BufferAttribute(new Float32Array(384*3),3).setUsage(T.DynamicDrawUsage);
  const glow = new T.BufferAttribute(new Float32Array(384*4),4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',xyz);
  geo.setAttribute('glow',glow);
  const mat = new T.ShaderMaterial({
    transparent:true, depthWrite:false, blending:T.AdditiveBlending,
    vertexShader: `
      attribute vec4 glow; varying vec3 dye;
      void main(){
        vec4 v = modelViewMatrix*vec4(position,1.);
        gl_Position = projectionMatrix*v;
        gl_PointSize = clamp(glow.w*158./max(.4,-v.z), 1., 54.);
        dye = glow.rgb*smoothstep(.35,1.35,-v.z);
      }`,
    fragmentShader: `
      varying vec3 dye;
      void main(){
        vec2 p = abs(gl_PointCoord*2.-1.);
        float r = max(0., 1.-length(p));
        float ray = max(0.,1.-min(p.x,p.y)*17.)*r;
        gl_FragColor = vec4(dye*(2.3*r*r*r*r + .18*r + .5*ray),1.);
      }`
  });
  const points = new T.Points(geo,mat);
  points.name = 'Manhattan • Street lights and keepsakes';
  points.frustumCulled = false;
  points.visible = false;
  scene.add(points);
  const ribbon = bookmark();
  scene.add(ribbon);
  let count = 0;
  function dot(x,y,z,c,size,strength=1) {
    xyz.setXYZ(count,x,y,z);
    glow.setXYZW(count++,c[0]*strength,c[1]*strength,c[2]*strength,size);
  }
  function street(e,n,y,c,size,light=1) {
    dot(465+.8746*e+.4848*n,y,-239.5+.4848*e-.8746*n,c,size,light);
  }
  function at(spot,a,p,player,t,success) {
    const {x,y,z,id} = spot, v = Math.min(1,a.value), pulse = Math.sin(t*3);
    if (id === 'page') {
      // A flying ribbon with a forked end, drifting just clear of the door.
      const cx = x+.25*Math.sin(t), cy = y+.13*pulse, cz = z+.17*Math.cos(t);
      ribbon.visible = !success;
      ribbon.position.set(cx,cy,cz);
      ribbon.material.rotation = .16+.24*Math.sin(t*1.8);
      for (let i=0;i<12;i++) {
        const f = (t*.52+i/12)%1;
        dot(cx+.28*Math.cos(i),cy-.23-.73*f,cz+.31*Math.sin(i),gold,.64,.83-f*.73);
      }
    } else if (id === 'cross' || id === 'run' || id === 'mile') {
      const [e,n] = toGrid(p.x,p.z);
      for (let i=0;i<24;i++) {
        const u = i/23;
        if (id === 'cross') {
          street(92+18*u,48.4+(i%2?1.6:-1.6),.3, u < v ? white : ice, .7, .7);
        } else if (id === 'run') {
          const active = (a.direction || -1) > 0 ? u < v : 1-u < v;
          street(28+46*u,i%2 ? 3.65 : -3.65,active ? 3.6 : 2.1+.4*Math.sin(t*2+u*12),
            active ? gold : ice,active ? 3 : 1.7,.9);
        } else {
          street(e+(a.direction||1)*(i+4),n+(i%2 ? 1.4 : -1.4),.25,
            u < v ? gold : ice,.75+.65*u,.65);
        }
      }
    } else if (id === 'post' || id === 'snow') {
      const list = id === 'post' ? boxes : snowmen;
      for (let k=0; k<list.length; k++) {
        const [bx,by,bz] = list[k];
        const done = id === 'post' ? a.part && a.target !== k : a.stamps & (1<<k);
        const r = id === 'post' ? 1.2 : by*.35;
        for (let j=0; j<17; j++) {
          const phase = turn*j/17+t*.8;
          dot(bx+r*Math.cos(phase),by*.8+.28*Math.sin(phase*2),bz+r*Math.sin(phase),
            done ? ice : gold, r*.31+.54, done ? .5 : 1);
        }
      }
    } else if (id === 'roof') {
      // Seven stars, fixed over the chimney at the roof starting heading.
      for (let k=0;k<dipper.length;k++) {
        const [dx,dy] = dipper[k];
        dot(x-8+dx*.73,201+dy,z-8-dx*.69,white,2.8,.6+v*.9);
        if (k && k<=v*8) {
          const [ox,oy] = dipper[k-1];
          for (let j=1;j<8;j++) {
            const h = ox+(dx-ox)*j/8;
            dot(x-8+h*.73,201+oy+(dy-oy)*j/8,z-8-h*.69,ice,.71,.65);
          }
        }
      }
    } else if (id === 'train' || id === 'cocoa') {
      const rise = id === 'train' ? .6 : .48;
      for (let i=0;i<36;i++) {
        const f = (t*rise+i/36)%1;
        dot(x+.28*Math.cos(f*10+i)+f*f, y+f*(1.5+v*3), z+.25*Math.sin(f*11+i),
          id==='train' ? ice : white, (.5+f*2)*(v+.46), .72*(1-f));
      }
    } else if (id === 'tree' || id === 'spire' || id === 'tower' || id === 'balloon') {
      const spire = id==='spire', tree = id==='tree';
      const radius = spire ? 38 : tree ? 9 : id==='tower' ? 6 : 11;
      for (let i=0;i<72;i++) {
        const f = i/72, phase = f*turn*1.5+t;
        const r = radius*(tree ? 1-.62*v*f : 1);
        dot(x+Math.cos(phase)*r,y+(tree ? -5+v*16 : 0)+f*(spire ? 22 : 3.5),z+Math.sin(phase)*r,
          f < v || a.lit ? white : gold,spire ? 11 : 1.6, .35+.65*f);
      }
    } else if (id === 'sky') {
      dot(...mast,white,120,a.lit ? 1.1 : .66+.3*pulse);
    } else {
      // The clock face follows the same sweep as the timing strip in the journal.
      const dx = Math.cos(player.yaw), dz = Math.sin(player.yaw);
      for (let i=0;i<36;i++) {
        const f = i/36, phase = (f-.5)*turn;
        dot(x+dx*.58*Math.sin(phase), y+.58*Math.cos(phase), z+dz*.58*Math.sin(phase),
          Math.abs(f-.5)<a.window ? gold : ice,.44, .74);
      }
      const phase = (a.needle-.5)*turn;
      dot(x+dx*.58*Math.sin(phase), y+.58*Math.cos(phase),z+dz*.58*Math.sin(phase),white,1.48);
      if (id==='show') for (let i=0;i<3;i++) dot(x+dx*(i-1)*.4,y+1,z+dz*(i-1)*.4,rose,1.9,i<a.part ? 1 : .18);
    }
    if (success) {
      // Short arcs under gravity, with a second emission for each coloured trail.
      const scale = spot.air ? 13 : (id === 'tower'||id === 'balloon' ? 5 : 1);
      const ahead = ['run','mile','cross','roof','snow','post','spire','sky'].includes(id);
      const ox = ahead ? success.x : x;
      const oz = ahead ? success.z : z;
      const oy = ahead ? success.y : y;
      const age = success.age;
      for (let i=0;i<76;i++) {
        const angle = i*2.4, speed = 1.32+Math.sin(i*137);
        for (let j=0; j<3; j++) {
          const h = age-.065*j-.012*(i%21);
          if (h < 0 || h>1.95) continue;
          const width = speed*scale*(1-Math.exp(-h*1.79));
          dot(ox+width*Math.cos(angle),oy+scale*h*(3+Math.sin(i*11)-2.2*h),oz+width*Math.sin(angle),
            colours[i%4],scale*(.78-.15*j), (1-h/1.95)*(1-j*.23)*.75);
        }
      }
    }
  }
  return {
    update(spot,a,p,player,t,success) {
      count = 0;
      ribbon.visible = false;
      if (spot) at(spot,a,p,player,t,success);
      points.visible = count>0;
      if (!count) return;
      geo.setDrawRange(0,count);
      xyz.needsUpdate = glow.needsUpdate = true;
    },
    hide() { points.visible = ribbon.visible = false; },
    dispose() {
      scene.remove(points,ribbon);
      geo.dispose(); mat.dispose();
      ribbon.material.map.dispose(); ribbon.material.dispose();
    }
  };
}

// Reuse the four Meshy cabins. Fit real stock, vendors and two-sided signage
// to their original centres. The street sees the back; the tree sees the front.
import * as T from 'three';
import { Batch, frame } from './batch.js';
import { grid } from '../xmas-circuit.js';

const stalls = [
  ['CEDAR', 'WREATHS  /  FIR',  '#10382f', '#b8dfaf', [.20,.64,.43]],
  ['COCOA', 'HOT  /  TO GO',   '#731b20', '#ffbe74', [.93,.13,.14]],
  ['SPICE', 'GINGER  /  STAR', '#12274e', '#8fc6ec', [.27,.49,.92]],
  ['NORTH', 'PAPER  /  STARS', '#5a2143', '#fda5ac', [.85,.37,.69]]
];
const tau = Math.PI * 2;
function signs(root) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext('2d');
  c.textAlign = 'center';
  stalls.forEach(([title, goods, ground, accent],i) => {
    c.save();
    c.translate(0,i*256);
    c.fillStyle = ground;
    c.fillRect(0,0,1024,256);
    c.strokeStyle = accent;
    c.lineWidth = 5;
    c.strokeRect(18,18,988,220);
    c.lineWidth = 1.8;
    c.strokeRect(27,27,970,202);
    c.fillStyle = '#fff1c7';
    c.font = 'bold 146px Georgia,serif';
    c.fillText(title,512,155,666);
    c.font = 'bold 40px Helvetica,Arial,sans-serif';
    c.fillStyle = accent;
    c.fillText(goods,512,211);
    for(const x of [110,914]) {
      c.save(); c.translate(x,128); c.beginPath();
      for(let j=0;j<16;j++) {
        const r = j%2 ? 18 : (j%4 ? 40 : 62);
        c.lineTo(r*Math.cos(j*tau/16),r*Math.sin(j*tau/16));
      }
      c.closePath(); c.fill(); c.restore();
    }
    c.restore();
  });
  const map = new T.CanvasTexture(canvas);
  map.anisotropy=4;
  const mat = new T.MeshBasicMaterial({map,toneMapped:false});
  const p=[], u=[], ix=[];
  return {
    place(x,y,z,width,i,side) {
      const a=p.length/3, dx=side*width*.5, dy=width*.125, v=1-.25*i;
      p.push(x-dx,y-dy,z,x+dx,y-dy,z,x+dx,y+dy,z,x-dx,y+dy,z);
      u.push(.002,v-.248,.998,v-.248,.998,v-.002,.002,v-.002);
      ix.push(a,a+1,a+2,a,a+2,a+3);
    },
    finish() {
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(u,2));
      geo.setIndex(ix);
      const mesh=new T.Mesh(geo,mat);
      mesh.name='Market · enamel signs';
      root.add(mesh);
    }
  };
}

export function winterMarket({scene,xmas,contacts}) {
  const cabin=xmas.scenery.find(s=>s.model.file==='xmas_market_stall_hd.glb')?.node;
  if (!cabin?.isInstancedMesh || cabin.count!==stalls.length) return;
  const yaw=-Math.atan2(.4848,.8746);
  const group=frame(scene,...grid(0,24,0),yaw);
  group.name='Winter market';
  const art=signs(group), batch=new Batch(), vendors=[];
  const wood=0x422317, brass=0xd49a51, porcelain=0xffeac1;
  const matrix=new T.Matrix4();
  group.updateMatrix();
  const inv=group.matrix.clone().invert();
  for(let i=0;i<stalls.length;i++) {
    cabin.getMatrixAt(i,matrix);
    const e=matrix.premultiply(inv).elements[12];
    const [, , , , tint]=stalls[i];
    cabin.setColorAt(i,new T.Color().setRGB(...tint));
    const dye=[0x175a40,0x981c1c,0x204879,0x872451][i];
    for(const side of [1,-1]){
      const w=side===1?1.87:2.52, y=side===1?3.3:2.02, z=side===1?2.095:-2.113;
      batch.box(e,y,z-side*.045,w+.126,w*.25+.12,.103,wood);
      batch.box(e,y,z+side*.012,w+.052,w*.25+.045,.03,brass,.02,.54);
      art.place(e,y,z+side*.029,w,i,side);
      for(const s of [-1,1]) {
        batch.box(e+s*w*.36,y,z-side*.16,.095,w*.25+.082,.28,wood);
        const x=e+s*(w*.5+.195);
        batch.tube(x,y+.11,z-.13*side,x,y+.11,z+.07*side,.021,brass,.02,.45);
        batch.tube(x,y-.16,z+.063*side,x,y+.09,z+.063*side,.077,porcelain,1.15);
        for (const h of [-.17,.1]) batch.tube(x,y+h,z+.063*side,x,y+h+.042,z+.063*side,.10,wood);
      }
      const [x,,zz]=grid(e,24-z,0);
      contacts.box('market hanging sign',x,y-w*.125-.06,zz,w+.63,w*.25+.15,.295,yaw,group);
    }
    // Two rows of jars, paper cones and parcels above the counter.
    for(const h of [1.44,1.83]){
      batch.box(e,h,-.74,2.92,.077,.54,wood);
      batch.box(e,h+.043,-.458,2.92,.042,.038,brass,.1,.38);
      for(let j=0;j<11;j++){
        const x=e-1.275+j*.254;
        const height=.16+.041*((j*13+i+Math.floor(h*10))%4);
        const color=[dye,brass,0x41614c,0xe2b48a,0xa53a28,0x50769a][(j+i*3)%6];
        const base=h+.04;
        if(i===0){
          batch.tube(x,base,-.58,x,base+height,-.58,.104,0x164329,.14,0,7,.02);
          batch.orb(x,base+height,-.58,.027,.028,.027,brass,.52);
        } else if(i===3){
          batch.box(x,base+height*.5,-.58,.177,height,.153,color,.245);
          batch.box(x,base+height*.5,-.58,.039,height+.012,.16,porcelain,.29);
        } else {
          batch.tube(x,base,-.58,x,base+height,-.58,.075,color,.12,.24);
          batch.tube(x,base+height,-.58,x,base+height+.038,-.58,.082,brass,.1,.42);
          batch.tube(x,base+.05,-.58,x,base+.113,-.58,.076,porcelain,.28);
        }
      }
    }
    for(const s of [-1,1]){
      batch.box(e+s*1.4,1.15,-.74,.1,2.27,.2,wood);
    }
    batch.box(e,.093,.32,2.87,.152,1.44,wood);
    batch.box(e,2.242,-.46,2.73,.036,.035,porcelain,1.4);
    const [x,,z]=grid(e+(i%2?-.24:.32),23.55,0);
    vendors.push({x,y:.169,z,h:-Math.PI-yaw,kind:[0,4,2,1][i],speed:0,
      phase:i*.91,scale:1.06,tilt:0,state:'walk',clothing:tint});
  }
  cabin.instanceColor.needsUpdate=true;
  cabin.material.defines.WINTER_MARKET=1;
  cabin.material.needsUpdate=true;
  art.finish();
  batch.build(group,'Market · fittings');
  return {
    update(eye,crowd,enabled){
      const d=group.position.distanceToSquared(eye);
      group.visible=enabled && d<135**2;
      if(group.visible && d<49**2) crowd.push(...vendors);
    }
  };
}

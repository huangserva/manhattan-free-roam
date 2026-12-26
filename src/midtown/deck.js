// Mechanical penthouse on the first holiday route. Metric, right-handed, Y up.
// The source collection and the reduction settings live in tools/holiday-hardware.py.
import * as T from 'three';
import {frame,Batch,Bulbs,seeded} from './batch.js';
import {stackFinish} from './chimney.js';
import {wallMaps} from './finishes.js';
import {vapour} from './steam.js';
import {roofSurface} from './surfaces.js';
const coal=0x232833, ebony=0x161920, iron=0x50535b, zinc=0xa2abae, enamel=0x839096,
      brass=0xbe783b, rust=0x863c21, oxide=0x4b6568, snow=0xb3bfcc, gold=0xffc274;
let fittings;
export function prepareFittings(){
  return fittings ||= imported().catch(e=>{fittings=null;throw e;});
}
async function imported(){
  const res=await fetch(new URL('./fittings.bin',import.meta.url));
  if(!res.ok)throw new Error('Missing roof parts');
  const data=await res.arrayBuffer(), dv=new DataView(data), shapes=[];
  if(dv.getUint32(0,false)!==0x4e595331) throw new Error('Incorrect fittings format');
  for(let i=4;i<data.byteLength;){
    const part=dv.getUint16(i,true),nv=dv.getUint16(i+2,true),nt=dv.getUint16(i+4,true);
    i+=8;
    const xyz=new Float32Array(nv*3), indices=new Uint16Array(nt*3);
    for(let j=0;j<xyz.length;j++,i+=2)xyz[j]=dv.getInt16(i,true)*.0001;
    for(let j=0;j<indices.length;j++,i+=2)indices[j]=dv.getUint16(i,true);
    let g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(xyz,3));g.setIndex(new T.BufferAttribute(indices,1));
    if(part!==2) g=g.toNonIndexed();
    g.computeVertexNormals();shapes[part]=g;
  }
  for(let i=1;i<=7;i++)if(!shapes[i])throw Error('Missing ventilation assembly '+i);
  return shapes;
}
function vent(b,f,x,y,z,w,h,rot=0) {
  // The opaque front service cover is parked behind the exposed slats.
  const shade=[0,0,0,0x6a7172,0x14171e,iron,0x767f80,0x434651];
  for(let n=3;n<=7;n++)b.solid(f[n],x,y,z-(n===4?.313:0),w/2.18,h/1.61,.88,shade[n],-1,n===7?.23:n===4?.0:.44,rot);
}
function serviceLamp(b,l,x,y,z,width){
  b.box(x,y+.141,z-.048,width+.22,.115,.434,coal,-1,.46);
  b.box(x,y+.21,z-.051,width+.24,.073,.448,snow);
  b.box(x,y,z,width,.148,.18,0xffc18c,.49,.06);
  for(let i=-2;i<=2;i++)b.box(x+i*width*.199,y,z+.093,.016,.22,.019,iron,-1,.15);
  for(let i=-1;i<=1;i++)l.dot(x+i*.255,y-.036,z+.14,.336,.46,gold);
}
function rail(b,x,z,x1,z1,h=.9,base=.0){
  const n=Math.ceil(Math.hypot(x-x1,z-z1)/1.9);
  for(let i=0;i<=n;i++){
    const u=x+(x1-x)*i/n,v=z+(z1-z)*i/n;
    b.tube(u,base,v,u,base+h,v,.035,iron,-1,.39,6);
    b.box(u,base+.06,v,.148,.1,.141,coal,-1,.27);
  }
  for(const y of [base+h*.48,base+h]) b.tube(x,y,z,x1,y,z1,.036,zinc,-1,.29,7);
}
function fan(b,x,y,z,r){
  // Inset fan, blades, hub and a raised two-ring finger guard
  b.tube(x,y,z,x,y+.135,z,r,coal,-1,.21,28);
  b.tube(x,y+.13,z,x,y+.16,z,r*.85,0x0b121b,-1,.078,28);
  for(let i=0;i<8;i++){
    const a=Math.PI*i/4;
    b.box(x+.46*r*Math.cos(a),y+.194,z+.46*r*Math.sin(a),r*.65,.03,r*.207,iron,-1,.16,-a+.27);
    b.tube(x,y+.267,z,x+r*Math.cos(a),y+.267,z+r*Math.sin(a),.016,zinc,-1,.27,5);
  }
  b.tube(x,y+.17,z,x,y+.289,z,r*.177,0x888682,-1,.35,10);
  for(const ratio of [.57,.855,.955]){
    const hoop=new T.TorusGeometry(r*ratio,.024,4,24);
    b.solid(hoop,x,y+.267,z,1,1,1,ratio>.9?zinc:enamel,-1,.45,[Math.PI*.5,0,0]);
  }
}
function airPlant(b,l,f,x,z,w,h,d,side){
  const front=z+d/2;
  b.box(x,h*.5,z,w+.103,h+.07,d+.11,coal,-1,.12);
  b.box(x,.24,z,w+.34,.42,d+.35,iron,-1,.19);
  for(const s of [-1,1]){
    const a=x+s*(w/2+.069);
    for(let j=0;j<4;j++){
      b.box(a,h*.51,z+(j-1.5)*d*.25,.10,h-.62,d*.25-.059,side===1?oxide:enamel,-1,.34);
      for(let r=0;r<6;r++)b.box(a+.065*s,h-.645-r*.111,z+(j-1.5)*d*.25,.045,.06,d*.25-.239,coal,-1,.235);
    }
    for(const z1 of [z-d/2+.016,front])b.box(a,h*.5,z1,.157,h,.202,zinc,-1,.49);
    for(const y of [.49,h-.32,h-.985])b.box(a,y,z,.178,.078,d+.16,iron,-1,.32);
    b.box(x+s*w*.475,h/2,front+.112,.117,h-.26,.125,enamel,-1,.23);
  }
  b.box(x,h+.09,z,w+.49,.204,d+.49,iron,-1,.34);
  b.box(x,h+.205,z,w+.47,.103,d+.476,snow,.0,.04);
  b.box(x,h*.5,front+.087,w-.095,h-.49,.116,oxide,-1,.24);
  vent(b,f,x,1.565,front+.14,w*.878,1.79);
  serviceLamp(b,l,x,h-.616,front+.344,.92);
  b.box(x,.536,front+.153,w-.37,.128,.159,coal,-1,.33);
  for(let k=0;k<4;k++)b.box(x+.53+k*.11,.56,front+.248,.076,.082,.021,k===0?0xf35b1b:zinc,k===0?.79:-1);
  for(const v of [-1,1])fan(b,x,h+.258,z+v*d*.23,w*.412);
}
function penthouse(b,l,f,rng){
  const x=29.99,z=9.62,front=12.275,w=6.43,d=5.31,h=4.43;
  // Original box remains the core. Staggered brickwork, stone coping, roof door.
  b.box(x,h*.5,z,w+.103,h+.01,d+.116,0x714036,-1,.063);
  for(let j=0;j<22;j++){
    const yy=.257+j*.183,off=(j%2)*.259;
    for(let i=-1;i<13;i++){
      const x0=Math.max(26.75,26.75+i*.51+off),x1=Math.min(33.24,26.75+(i+1)*.51+off-.017);
      if(x1<=x0)continue;
      const tint=[0x96553a,0x95573e,0x773c2c,0x8a4935,0x874530][Math.floor(rng()*5)];
      b.box((x0+x1)*.5,yy,front+.099,x1-x0,.166,.118,tint,-1);
      if(i>=10)continue;
      const z0=Math.max(6.93,6.93+i*.535+off),z1=Math.min(12.32,6.93+(i+1)*.535+off-.017);
      if(z1>z0)b.box(26.667,yy,(z0+z1)*.5,.124,.166,z1-z0,tint,-1);
    }
  }
  b.box(x,.211,z,w+.384,.363,d+.407,coal,-1,.25);
  b.box(x,h-.211,z,w+.473,.279,d+.49,0xa49782,-1);
  b.box(x,h-.046,z,w+.62,.113,d+.63,coal,-1,.35);
  b.box(x,h+.055,z,w+.59,.115,d+.599,0x9ca3af);
  b.box(27.92,1.533,12.476,1.53,2.886,.167,0x382e29,-1);
  b.box(27.92,1.48,12.582,1.269,2.74,.128,0x773c30,-1,.18);
  b.box(27.92,2.095,12.66,.825,.876,.05,coal,-1,.3);
  b.box(27.92,2.095,12.704,.69,.747,.053,0xffbb79,.315);
  for(let i=-1;i<=1;i++)b.box(27.92+i*.232,2.095,12.744,.026,.792,.024,iron,-1);
  b.box(27.92,2.095,12.749,.72,.026,.024,iron,-1);
  b.box(27.92,.434,12.663,1.22,.374,.027,iron,-1,.36);
  b.box(27.92,.123,12.695,1.71,.214,.906,0x786f64,-1,.12);
  b.box(28.378,1.36,12.731,.196,.073,.15,brass,-1,.52);
  serviceLamp(b,l,27.905,3.35,12.61,1.074);
  b.box(30.415,1.93,12.464,2.786,2.128,.11,0x362f2b,-1);
  vent(b,f,30.415,1.896,12.555,2.685,1.955);
  // Real ladder over the front parapet, with a short upper railing.
  for(const x1 of [32.24,32.9]){
    b.tube(x1,.28,12.83,x1,5.24,12.83,.043,zinc,-1,.63);
    b.tube(x1,5.24,12.83,x1,5.29,12.12,.044,zinc,-1,.62);
    b.tube(x1,5.29,12.12,x1,4.55,12.12,.044,zinc,-1,.62);
    for(const y of [.62,2.24,3.925])b.box(x1,y,12.665,.075,.08,.416,iron,-1,.36);
  }
  for(let i=0;i<14;i++)b.tube(32.24,.416+.324*i,12.83,32.9,.416+.324*i,12.83,.025,zinc,-1,.43,6);
  rail(b,27.03,12.021,31.798,12.021,.96,4.5);
  rail(b,27.03,12.021,27.03,7.51,.96,4.5);
  for(let i=0;i<3;i++){
    let x1=30.53+i*.874;
    b.tube(x1,4.43,7.941,x1,4.86,7.941,.37,coal,-1,.15,12,.73);
    b.tube(x1,4.78,7.941,x1,5.99,7.941,.24,iron,-1,.59,12);
    b.tube(x1,5.95,7.941,x1,6.122,7.941,.379,zinc,0,.42,12,.4);
  }
  fan(b,28.712,4.55,9.071,1.23);
}

function utilities(b,l,f){
  // Fitted pipe elbows run into the service risers at one end and into
  // the casing at the other. Cover the roof penetration with a boot.
  for(let j=0;j<3;j++){
    const x=16.673+j*.766,z=4.068;
    b.solid(f[2],x,1.038,3.427,1.01,1.22,1.42,j===0?rust:zinc,-1,.43);
    b.tube(x+.646,.068,2.27,x+.646,2.25,2.27,.125,iron,-1,.3);
    b.tube(x+.646,.25,2.27,x+.646,.315,2.27,.18,brass,-1,.4);
  }
  for(const [x,z,rot] of [[26.91,10.359,Math.PI/2],[26.93,9.045,Math.PI/2],[36.784,3.105,0]]){
    const dx=Math.sin(rot),dz=Math.cos(rot);
    b.solid(f[2],x-1.366*dx,.37,z-1.366*dz,1.35,1.69,1.48,0xa97746,-1,.43,rot+Math.PI);
    b.tube(x-1.39*dx,.025,z-1.39*dz,x-1.39*dx,.42,z-1.39*dz,.141,iron,-1,.41);
    b.tube(x-1.39*dx,.038,z-1.39*dz,x-1.39*dx,.148,z-1.39*dz,.238,coal,-1,.25);
    b.tube(x-1.39*dx,.22,z-1.39*dz,x-1.39*dx,.25,z-1.39*dz,.161,zinc,-1,.39);
  }
  for(const [x,z,end,r] of [[18.39,2.14,36.4,.17],[18.3,2.685,36.4,.117],[22.78,3.227,32.87,.104]]){
    b.tube(x,.468,z,end,.468,z,r,z===2.685?brass:zinc,-1,.6,10);
    for(let u=x;u<end;u+=2.16){
      b.tube(u,.468,z,u+.145,.468,z,r+.048,iron,-1,.35);
      b.box(u+.07,.206,z,.22,.355,.44,iron,-1,.3);
    }
    for(const u of [x,end]){
      b.tube(u,.068,z,u,.466,z,r,iron,-1,.49);
      b.orb(u,.47,z,r*1.125,r*1.125,r*1.125,zinc,-1,.55);
    }
  }
  // Bladed intake in a steel frame, using a single repeating Charge grate cell.
  b.box(23.37,.442,4.237,2.07,.793,1.45,iron,-1,.26);
  b.box(23.37,.847,4.237,1.922,.095,1.294,ebony,-1,.03);
  for(let ix=0;ix<12;ix++)for(let iz=0;iz<8;iz++){
    b.solid(f[1],22.49+ix*.16,.90,3.677+iz*.16,.16,.84,.16,zinc,-1,.5);
  }
  for(const z of [3.545,4.928])b.box(23.37,.902,z,2.04,.178,.102,enamel,-1,.36);
  for(const x of [22.373,24.367])b.box(x,.902,4.238,.09,.178,1.47,enamel,-1,.36);
  b.box(23.37,.725,5.022,1.16,.083,.05,gold,.51);
  l.dot(23.37,.754,5.1,.17,.38);
}
function parapet(b,l,rng){
  for(const z of [.193,14.876]){
    b.box(20.9,.318,z,41.762,.646,.376,0x63534a,-1);
    b.box(20.9,.65,z,41.8,.129,.436,iron,-1,.36);
    for(let n=0;n<27;n++){
      const x=.794+n*1.549;
      b.box(x,.754+rng()*.018,z,1.548,.082+.024*rng(),.428+.031*rng(),snow);
      if(n%4===0)b.box(x,.331,z,.423,.666,.558,0x857768,-1);
    }
  }
  for(const x of [.19,41.57]){
    b.box(x,.335,7.535,.382,.652,14.7,0x63534a,-1);
    b.box(x,.65,7.535,.443,.141,14.7,iron,-1,.31);
    b.box(x,.74,7.535,.46,.09,14.57,snow);
    for(const z of [.614,14.451]){
      b.box(x,.472,z,.532,.96,.575,iron,-1,.25);
      b.tube(x,.907,z,x,1.314,z,.098,ebony,-1,.33,8);
      b.tube(x,1.312,z,x,1.554,z,.107,0xfa3014,1.27,.33,8,.93);
      l.dot(x,1.53,z,.71,.92,0xff4122);
    }
  }
  rail(b,16.165,.29,33.223,.29,.62,.71);
  rail(b,41.531,.808,41.531,12.09,.61,.71);
}
export async function deck(){
  const [f,maps]=await Promise.all([prepareFittings(),wallMaps()]), group=new T.Group(),root=frame(group,644.3,190,-310.4,-.501063294474357);
  group.name='East Midtown • delivery 01';
  const b=new Batch('roof'),l=new Bulbs(),rng=seeded(79387);
  roofSurface(root);
  airPlant(b,l,f,17.73,6.48,2.64,3.63,6.03,1);
  airPlant(b,l,f,36.36,5.59,2.74,3.25,6.40,0);
  penthouse(b,l,f,rng);parapet(b,l,rng);
  b.build(root,'Mechanical penthouse and air handlers');
  const small=new Batch('roof');
  utilities(small,l,f);
  vapour(root,null,[[30.53,6.079,7.94],[32.278,6.079,7.94],[17.73,4.029,5.093],[23.36,.91,4.23]]);
  const service=small.build(root,'Charge • inlet grille and pipework');
  group.userData.contacts=(field)=>{
    const yaw=root.rotation.y,c=Math.cos(yaw),s=Math.sin(yaw),p=root.position;
    const add=(label,x,z,w,h,d,base=0)=>field.box(label,p.x+x*c+z*s,p.y+base,p.z-x*s+z*c,w,h,d,yaw,group);
    for(const [x,z,w,h,d] of [[17.73,6.48,2.64,3.63,6.03],[36.36,5.59,2.74,3.25,6.40]]){
      add('ventilation casing',x,z,w+.316,h+.26,d+.414);
      for(const i of [-1,1])add('condenser fan',x,z+i*d*.23,w*.834,.297,w*.834,h+.254);
    }
    add('penthouse',29.99,9.62,6.82,4.55,5.724);
    add('roof hatch',27.92,12.617,1.541,3.07,.303);
    add('ladder',32.57,12.709,.781,5.288,.313);
    add('rail',29.44,12.019,4.88,1.062,.091,4.439);
    add('rail',27.023,9.73,.098,1.062,4.62,4.439);
    add('penthouse fan',28.712,9.071,2.451,.295,2.451,4.546);
    for(let i=0;i<3;i++){
      add('exhaust',30.53+i*.874,7.941,.681,1.72,.681,4.41);
      add('riser',17.319+i*.766,2.778,.46,2.269,1.353);
    }
    for(const [x,z,d,r] of [[18.39,2.14,36.4,.17],[18.3,2.685,36.4,.117],[22.78,3.227,32.87,.104]])
      add('supply line',(x+d)*.5,z,d-x+2*r,.504+r,2*r+.07);
    for(const z of [10.359,9.045])add('valve',26.07,z,1.445,1.15,.415);
    add('intake',23.37,4.237,2.08,1.01,1.487);
    for(const z of [.19,14.88])add('coping',20.88,z,41.76,.796,.439);
    for(const x of [.19,41.57]){
      add('coping',x,7.53,.46,.796,15.07);
      for(const z of [.614,14.451])add('beacon',x,z,.328,1.57,.328);
    }
    add('rail',24.69,.29,17.105,.73,.076,.622);
    add('rail',41.53,6.439,.076,.73,11.342,.622);
  };
  group.userData.stackMaterial=original=>stackFinish(original,maps);
  group.userData.detail=(d)=>{service.visible=d<90;};
  l.build(root);
  return group;
}

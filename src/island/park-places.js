// Furniture follows the mapped curves, not a parallel approximation to a
// course. Signs use street names. The furnishings are original scenic pieces.
import {roadEdge} from './kerbs.js';

const routes=new Map([
  ['East Drive',0],['West Drive',1],['Center Drive',2],
  ['Fort Tryon Place',3],['Margaret Corbin Drive',3],
  ['Battery Bikeway',4],['Hudson River Greenway',5],['East River Greenway',6],
  ['Riverside Park South Bike Path',7],['Fort Washington Park Greenway',8],
  ['Harlem River Drive Greenway',9],['Hudson River Park Esplanade',10],
  ['East River Esplanade',11],['Battery Park City Greenway',12],['Riverside Park South Esplanade',13],
  ['East Midtown Greenway',14],['Northwest Central Park Loop',15],
]);

// The first and last posts are inside this footprint. Along the long
// dimension, check a line of overlapping discs, not just the midpoint.
export const sizes={
  bench:[2.13,.79,1.01],urn:[.92,.92,1.21],sign:[1.98,.32,2.73],
  rail:[7.67,.35,1.16],quay:[7.67,.4,1.2],mast:[1.21,.82,4.67],
  wall:[5.5,.68,1.05],shelter:[6.76,6.76,5.85],
};
const cell=64;
const bin=(i,j)=>i*4096+j;
const parkRoad=r=>r.k===1||r.k===0&&routes.get(r.n)===3;
const offset=(x,z)=>Math.floor(x/cell)*4096+Math.floor(z/cell);

// Kerbs already cover motorists and cyclists. Keep unpainted paths
// and crosswalks free as well, only indexing those near the trails.
function paths(roads,ways){
  const cells=new Map();
  for(const {p} of ways){
    for(let i=0;i+3<p.length;i+=2){
      const x=Math.floor((Math.max(p[i],p[i+2])+32)/cell),z=Math.floor((Math.max(p[i+1],p[i+3])+32)/cell);
      for(let a=Math.floor((Math.min(p[i],p[i+2])-32)/cell);a<=x;a++)
        for(let b=Math.floor((Math.min(p[i+1],p[i+3])-32)/cell);b<=z;b++)cells.set(bin(a,b),[]);
    }
  }
  for(const r of roads){
    if(!r.k||r.k===1&&r.bk)continue;
    const p=r.p,w=r.w*.5,pad=w+5;
    for(let i=0;i+3<p.length;i+=2){
      if(r.y&&Math.min(r.y[i/2],r.y[i/2+1])>2.8)continue;
      const x=p[i],z=p[i+1],X=p[i+2],Z=p[i+3];
      const endX=Math.floor((Math.max(x,X)+pad)/cell),endZ=Math.floor((Math.max(z,Z)+pad)/cell);
      let leg;
      for(let a=Math.floor((Math.min(x,X)-pad)/cell);a<=endX;a++)
        for(let b=Math.floor((Math.min(z,Z)-pad)/cell);b<=endZ;b++){
          const entries=cells.get(bin(a,b));
          if(!entries)continue;
          entries.push(leg??={x,z,u:X-x,v:Z-z,w,inv:1/Math.max(.0001,(X-x)**2+(Z-z)**2)});
        }
    }
  }
  return (x,z,r)=>{
    const rows=cells.get(offset(x,z));
    if(!rows)return false;
    for(const l of rows){
      const a=x-l.x,b=z-l.z;
      const t=Math.max(0,Math.min(1,(a*l.u+b*l.v)*l.inv));
      if((a-t*l.u)**2+(b-t*l.v)**2<(r+l.w)**2)return false;
    }
    return true;
  };
}

// Local +Z is the front. Box offsets and rotations use the same convention
// as the rendering transform. Visitors can walk through the gazebo.
function collide(field,{kind,x,z,yaw}){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const box=(u,y,v,w,h,d)=>field.box('park '+kind,x+u*c+v*s,y,z-u*s+v*c,w,h,d,yaw);
  const post=(u,y,v,r,h)=>field.post('park '+kind,x+u*c+v*s,y,z-u*s+v*c,r,h);
  switch(kind){
    case 'bench':
      box(0,0,.012,2.08,.49,.646);
      box(0,.49,-.29,2.06,.49,.176);
      for(const a of [-.91,.91])box(a,.48,.017,.075,.218,.53);
      break;
    case 'sign':
      for(const a of [-.81,.81])post(a,0,0,.104,2.7);
      box(0,1.22,0,1.98,1.25,.175);
      break;
    case 'urn':post(0,0,0,.424,1.15);break;
    case 'shelter':
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4,u=2.7*Math.sin(a),v=2.7*Math.cos(a);
        box(u,0,v,.343,.46,.343);
        post(u,.45,v,.155,2.73);
        for(const dir of [-1,1]){
          const b=a+dir*Math.PI/8,U=u+dir*.344*Math.cos(b),V=v-dir*.344*Math.sin(b);
          field.box('park shelter',x+U*c+V*s,2.304,z-U*s+V*c,.72,.558,.155,yaw+b);
        }
      }
      post(0,2.196,0,.154,.65);
      post(0,2.75,0,3.37,.71);
      post(0,3.46,0,2.46,.52);
      post(0,3.98,0,1.49,.48);
      post(0,4.46,0,.843,.97);
      post(0,5.43,0,.09,.42);
      break;
    case 'mast':
      box(0,0,0,.99,1.65,.68);
      post(0,1.646,-.126,.091,2.44);
      post(0,4.08,-.126,.177,.574);
      box(0,3.088,-.126,1.12,.561,.213);
      box(0,2.05,-.126,1.14,.73,.091);
      break;
    default:{
      const [w,d,h]=sizes[kind];
      box(0,0,0,w,h,d);
    }
  }
}

// Compose the five entrances as recognisable views of different routes.
// Coordinates are (prop, right, metres down the approach, turn).
// Each uses the same collision / water / pavement checks as the infill.
const arrivals=[
  [0,1008.84,-1448.33,-1.967,[
    ['sign',-7.22,11,.42],['bench',-7.32,6.68],['urn',-7.35,8.65],
    ['rail',-6.86,25.75],['bench',10.9,9.2],['urn',11.21,11.54],
    ['rail',11.15,14,-1.78],['shelter',-19,28,.45],['rail',-15,35],['rail',-15.31,8.55,1.16],
  ]],
  [1,1243.98,-2905.48,-2.5665,[
    ['sign',-7.41,12.36,.41],['urn',-6.81,10.42],['bench',-5.62,6.5],
    ['rail',-11.06,21.23,1.98],['bench',3.82,7.1,-1.16],['urn',3.39,9.18],
    ['rail',2.16,14.1,-1.26],['shelter',18,31,-.3],['rail',-15.45,24.5,1.98],['bench',-13.5,14.9,1.83],
  ]],
  [3,4425.21,-11865.62,.5196,[
    ['sign',-7.56,10,.36],['urn',-7.74,12.05],['wall',-7.5,16.7],
    ['bench',6.98,7.95],['urn',6.56,6.12],['wall',6.33,21.55],
  ]],
  [4,-2423.4,6059.3,-.7045,[
    ['sign',-6.47,7.48,.5],['urn',-5.85,6.19],['mast',-4.64,11.15,.62],['mast',.3,24,.12],
    ['bench',-3.35,27,.78],['quay',2.12,31,.96],['urn',-.87,21.6],
  ]],
  [5,-2324.44,3547.93,.13255,[
    ['sign',-4.15,9.08,.49],['urn',-4.34,7.56],['bench',-3.25,13.5],
    ['quay',3.12,9.15],['mast',2.94,16,-.58],['quay',3.1,22.54],
    ['mast',-8.35,13,.92],['quay',-8.52,19.03],['quay',-8.52,26.77],
  ]],
];

export function trailPlaces(city,colliders){
  const field=colliders.contacts,grid=city.island.grid,edge=roadEdge(city.roads);
  const ways=city.roads.filter(r=>routes.has(r.n)&&parkRoad(r));
  const offPath=paths(city.roads,ways),places=[];
  let seed=1942;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  function place(kind,id,x,z,yaw){
    const [width,depth,height]=sizes[kind],radius=depth*.5;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const steps=kind==='shelter'?0:Math.ceil(width/.88);
    const probe=Math.hypot(radius,.44);
    for(let i=0;i<=steps;i++){
      const u=steps?(i/steps-.5)*width:0;
      const a=x+u*c,b=z-u*s;
      if(edge(a,b,0,true)<probe+.69||!offPath(a,b,probe+.4)||
        grid.reserved(a,b,probe+.85)||field.hit(a,b,.02,height+.13,probe+.34)||
        colliders.hit(a,b,.03,Math.max(height,3.86),probe+.25))return false;
      if(colliders.water(a,b)||colliders.water(a+s*radius,b+c*radius)||
        colliders.water(a-s*radius,b-c*radius))return false;
    }
    // An old pier may taper more sharply than an ordinary pavement.
    // Follow the full length of each cable rail right to its end stones.
    if(kind==='quay'){
      for(let step=0;step<=32;step++){
        const u=(step/32-.5)*width,a=x+u*c,b=z-u*s;
        for(const v of [-.23,0,.23])if(colliders.water(a+s*v,b+c*v))return false;
      }
    }
    if(kind==='shelter'){
      for(let i=0;i<16;i++){
        const a=x+Math.cos(i*Math.PI/8)*3.38,b=z+Math.sin(i*Math.PI/8)*3.38;
        if(colliders.water(a,b)||colliders.hit(a,b,.03,6,.45))return false;
      }
    }
    const key=Math.imul(Math.round(x*11),2246822519)^Math.imul(Math.round(z*11),3266489917);
    const p={kind,id,x,z,yaw,tone:(key>>>0)/4294967296};
    places.push(p);collide(field,p);
    return true;
  }

  for(const [id,x,z,a,row] of arrivals){
    const c=Math.cos(a),s=Math.sin(a);
    for(const [kind,u,v,yaw=-Math.sign(u)*Math.PI*.5] of row){
      probe:for(const t of [0,.76,-.76,1.5,-1.5,2.4,-2.4,3.4,-3.4]){
        const w=u+t*Math.sign(u);
        for(const h of [0,.82,-.82,1.65,-1.65,2.47,-2.47]){
          if(place(kind,id,x+c*w+s*(v+h),z+s*w-c*(v+h),yaw-a))break probe;
        }
      }
    }
  }

  const accents=places.filter(o=>o.kind==='sign'||o.kind==='mast');
  for(const r of ways){
    const {p,y}=r,id=routes.get(r.n);
    seed=Math.imul(Math.round(p[0]*10),73856093)^Math.imul(Math.round(p[1]*10),19349663);
    const maritime=id>=4&&id<15;
    const sparse=id>=10;
    let remaining=(sparse?13:5)+random()*(sparse?20:13);
    for(let i=0;i+3<p.length;i+=2){
      const dx=p[i+2]-p[i],dz=p[i+3]-p[i+1],length=Math.hypot(dx,dz);
      if(length<.01)continue;
      const nx=-dz/length,nz=dx/length;
      for(;remaining<length;remaining+=(sparse?23:11)+random()*(sparse?25:10)){
        if(y&&Math.max(y[i/2],y[i/2+1])>.18)continue;
        const fraction=remaining/length,x=p[i]+dx*fraction,z=p[i+1]+dz*fraction;
        if(arrivals.some(([,X,Z])=>(X-x)**2+(Z-z)**2<30**2))continue;
        const pick=random();
        const type=pick<.059?'sign':pick<.32?'bench':pick<.46?'urn':
          maritime?(pick<.59?'mast':'quay'):id===3?'wall':'rail';
        const gap=type==='sign'?83:type==='mast'?46:0;
        if(gap&&accents.some(p=>p.kind===type&&(p.x-x)**2+(p.z-z)**2<gap**2))continue;
        const side=random()<.5?-1:1,variation=.94*random();
        for(const dir of [side,-side]){
          const off=dir*(r.w*.5+1.4+variation+(type==='sign'?.79:0));
          const yaw=Math.atan2(-nx*dir,-nz*dir)+dir*(type==='sign'?1.12:type==='mast'?.56:0);
          if(place(type,id,x+nx*off,z+nz*off,yaw)){
            if(gap)accents.push(places[places.length-1]);
            break;
          }
        }
      }
      remaining-=length;
    }
  }
  return places;
}

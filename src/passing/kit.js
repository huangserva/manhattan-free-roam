// All moving parts are rigid. Joint 0 is the support and never moves.
// A piece takes one draw call, including hinges, axles and small releases.
import {Euler, Matrix4, Vector3, BufferAttribute} from 'three';

export const count=20;
export const P={
  ink:0x142735,iron:0x294455,green:0x157667,teal:0x25c2b7,blue:0x2765ae,sky:0x8ddcf4,
  red:0xe63536,ruby:0x8b2036,orange:0xff7736,gold:0xf4af38,lemon:0xffda68,
  pink:0xf97594,cream:0xffefce,white:0xfffaf3,tin:0xc7d8e1,bronze:0xad6c39,wood:0x904e38
};
export const PI=Math.PI,turn=2*PI,pair=[-1,1];
export function ease(t){return t<=0?0:t>=1?1:t*t*(3-2*t);}
export function lift(t,delay=0,speed=.65,duration=3.4){
  return ease((t-delay)/speed)*(1-ease((t-delay-duration)/speed));
}

export function kit(pack){
  const matrices=Array.from({length:count},()=>new Matrix4());
  const ranges=[],transforms=[],solids=[];
  const rotation=new Euler(),scale=new Vector3();
  function bind(id){ranges.push([pack.count,id]);}
  function joint(tick,parent=0){
    const id=transforms.length+1;
    if(id>=count)throw new Error('Too many moving parts in one street piece');
    const m=matrices[id];
    const at=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>{
      m.makeRotationFromEuler(rotation.set(rx,ry,rz,'ZXY'));
      m.scale(scale.set(Math.max(.0001,sx),Math.max(.0001,sy),Math.max(.0001,sz)));
      m.setPosition(x,y,z);
      if(parent)m.premultiply(matrices[parent]);
    };
    bind(id);
    transforms.push((clock,age,active,bell)=>tick(at,clock,age,active,bell));
    return id;
  }
  function bake(){
    const geo=pack.geometry(),index=new Uint8Array(pack.count);
    for(let i=0;i<ranges.length;i++){
      const [from,id]=ranges[i];
      index.fill(id,from,ranges[i+1]?.[0]??pack.count);
    }
    geo.setAttribute('hinge',new BufferAttribute(index,1));
    // Account for airborne paper, kites, and long-armed weathervanes.
    geo.boundingSphere.center.set(0,2,0);geo.boundingSphere.radius=10;
    return geo;
  }
  function animate(clock,age,bell){
    const active=lift(age,0,.62,4.5);
    for(const tick of transforms)tick(clock,age,active,bell);
    return active;
  }
  function box(x,y,z,w,h,d,c,g=0,m=.15,r=0){pack.box(x,y,z,w,h,d,c,g,m,r);}
  function rod(x,y,z,X,Y,Z,r,c,g=0,m=.45,n=9,taper=1){
    pack.tube(x,y,z,X,Y,Z,r,c,g,m,n,taper);
  }
  function ball(x,y,z,a,b,d,c,g=0,m=.25,n=10){pack.orb(x,y,z,a,b,d,c,g,m,n);}
  function coin(x,y,z,r,d,c,g=0,m=.55,n=18){
    rod(x,y,z-d/2,x,y,z+d/2,r,c,g,m,n);
  }
  function tri(a,b,c,tint,g=0,m=.12){
    const [x,y,z]=a,u=b[0]-x,v=b[1]-y,w=b[2]-z,l=c[0]-x,h=c[1]-y,k=c[2]-z;
    const X=v*k-w*h,Y=w*l-u*k,Z=u*h-v*l,n=Math.hypot(X,Y,Z)||1;
    const i=pack.start(3,1,tint,g,m);
    for(const p of [a,b,c])pack.vertex(p[0],p[1],p[2],X/n,Y/n,Z/n);
    pack.tri(i,i+1,i+2);
  }
  function hoop(x,y,z,r,d,c,g=0,m=.75,n=20,from=0,to=turn){
    let u=x+r*Math.cos(from),v=y+r*Math.sin(from);
    for(let j=1;j<=n;j++){
      const a=from+(to-from)*j/n,X=x+r*Math.cos(a),Y=y+r*Math.sin(a);
      rod(u,v,z,X,Y,z,d,c,g,m,6);u=X;v=Y;
    }
  }
  function solid(w,h,d,y=0,x=0,z=0){solids.push({w,h,d,y,x,z});}
  function plinth(col=P.green,h=1.03,w=.95,d=.66){
    solid(w,h,d);
    box(0,.13,0,w,.26,d,P.ink);
    box(0,.29,0,w-.032,.065,d-.032,P.bronze);
    box(0,(h+.28)/2,0,w-.09,h-.28,d-.09,col,.04);
    for(const v of pair){
      box(v*(w*.5-.093),h*.5+.122,0,.041,h-.315,d-.071,P.gold,.25,.72);
      box(0,h*.61,v*(d*.5-.042),w*.59,h*.32,.028,P.ink);
      coin(0,h*.61,v*(d*.5-.024),Math.min(.116,w*.115),.038,P.gold,.32);
      coin(0,h*.61,v*(d*.5-.002),Math.min(.06,w*.065),.024,col,.45);
    }
    box(0,h-.065,0,w,.13,d,P.iron);box(0,h-.012,0,w+.02,.024,d+.02,P.gold,.22,.65);
  }
  function post(h,c=P.iron,r=.075){
    rod(0,0,0,0,h,0,r,c,.05,.75,12);
    for(const y of [.07,.25,h-.085])rod(0,y-.05,0,0,y+.05,0,y===.07?.25:r*1.8,y===.07?P.ink:P.gold,.16,.63,12);
    solid(.38,h,.38);
  }
  return {matrices,bake,animate,solids,box,rod,ball,coin,tri,hoop,joint,bind,solid,plinth,post};
}

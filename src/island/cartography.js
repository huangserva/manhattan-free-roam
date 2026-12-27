import {L} from '../lang.js';
import {keyOf} from './passport.js';
import {metres} from './boroughs.js';

const size=380,bin=(x,z)=>Math.floor(x/size)*4096+Math.floor(z/size);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const name=o=>L(o.zh||o.n,o.n);
const water='#a1cdd5',navy='#112e38',cream='#fffef5',red='#e6472e',teal='#078366';
const priority=new Set(['battery','soho','village','flatiron','times','park','harlem','washington','inwood']);

// Keep unprojected paths in small buckets. Only rasterize once for the
// overview; detailed views below street level always use the vector data.
function prepare(city) {
  const land=new Path2D(),parks=new Path2D(),ponds=new Path2D();
  const tiles=new Map(), b=city.meta.bounds;
  const ring=(path,p)=>{
    path.moveTo(p[0],p[1]);
    for(let j=2;j<p.length;j+=2)path.lineTo(p[j],p[j+1]);
    path.closePath();
  };
  if(city.island)ring(land,city.island.shore);
  else land.rect(b.x0,b.z0,b.x1-b.x0,b.z1-b.z0);
  for(const a of city.areas){
    const path=a.k==='water'?ponds:a.k==='pier'?land:parks;
    ring(path,a.p);
    for(const p of a.o||[])ring(path,p);
  }
  function tile(x,z) {
    const id=bin(x,z);
    if(!tiles.has(id))tiles.set(id,{house:new Path2D(),foot:new Path2D(),road:new Path2D(),
      main:new Path2D(),green:new Path2D(),labels:[]});
    return tiles.get(id);
  }
  for(const b of city.buildings)if(!b.m)ring(tile(b.p[0],b.p[1]).house,b.p);
  for(const r of city.roads){
    if(r.k===2)continue;
    const p=r.p,t=tile(p[0],p[1]);
    const path=r.bk?t.green:r.k!==0?t.foot:r.c<2?t.main:t.road;
    path.moveTo(p[0],p[1]);
    let max=0,long;
    for(let i=2;i<p.length;i+=2){
      path.lineTo(p[i],p[i+1]);
      const x=p[i]-p[i-2],z=p[i+1]-p[i-1],len=Math.hypot(x,z);
      if(r.n&&len>max){max=len;long={n:r.n,x:p[i]-x*.5,z:p[i+1]-z*.5,angle:Math.atan2(z,x)+(x<0?Math.PI:0),len};}
    }
    if(max>23)t.labels.push(long);
  }
  const draw=(ctx,w,h,x,z,k)=>{
    ctx.fillStyle=water;ctx.fillRect(0,0,w,h);
    ctx.save();ctx.translate(w*.5-x*k,h*.5-z*k);ctx.scale(k,k);
    ctx.fillStyle='#f4f1df';ctx.fill(land);
    ctx.strokeStyle='#6299a0';ctx.lineWidth=1.2/k;ctx.stroke(land);
    ctx.fillStyle='#b3d4ab';ctx.fill(parks);
    ctx.fillStyle=water;ctx.fill(ponds);
    const visible=[],dx=w*.5/k+410,dz=h*.5/k+410;
    for(let i=Math.floor((x-dx)/size);i<=Math.floor((x+dx)/size);i++){
      for(let j=Math.floor((z-dz)/size);j<=Math.floor((z+dz)/size);j++){
        const t=tiles.get(i*4096+j);if(t)visible.push(t);
      }
    }
    if(k>=.125){
      ctx.fillStyle='#dbd7c5';
      for(const t of visible)ctx.fill(t.house);
    }
    ctx.lineCap=ctx.lineJoin='round';
    for(const [type,color,width] of [
      ['foot','#e0dbc5',1.85],['road','#fffef7',6.1],['main','#e4c599',11],['main','#fff8e8',8.25],
      ['green','#62b49c',3.2]]){
      if(k<.12&&type==='foot')continue;
      ctx.strokeStyle=color;ctx.lineWidth=Math.max((type==='green'?.95:.58)/k,width);
      for(const t of visible)ctx.stroke(t[type]);
    }
    ctx.restore();
    if(k<.66)return;
    const density=new Set();
    ctx.fillStyle='#6a6d5e';ctx.font='500 11px system-ui';ctx.textBaseline='middle';ctx.textAlign='center';
    for(const t of visible)for(const a of t.labels){
      const X=w/2+(a.x-x)*k,Z=h/2+(a.z-z)*k;
      if(X<4||X>w-4||Z<4||Z>h-4||a.len*k<a.n.length*6)continue;
      const cell=Math.round(X/126)+100*Math.round(Z/64);
      if(density.has(cell))continue;
      density.add(cell);
      ctx.save();ctx.translate(X,Z);ctx.rotate(a.angle);
      ctx.lineWidth=3.4;ctx.strokeStyle=cream;ctx.strokeText(a.n,0,0);ctx.fillText(a.n,0,0);ctx.restore();
    }
  };
  const mini=document.createElement('canvas'), at=.116;
  mini.width=Math.ceil((b.x1-b.x0+290)*at);mini.height=Math.ceil((b.z1-b.z0+290)*at);
  const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;
  draw(mini.getContext('2d'),mini.width,mini.height,cx,cz,at);
  return (ctx,w,h,x,z,k)=>{
    if(k>.095)return draw(ctx,w,h,x,z,k);
    ctx.fillStyle=water;ctx.fillRect(0,0,w,h);
    const W=mini.width*k/at,H=mini.height*k/at;
    ctx.drawImage(mini,(w-W)/2+(cx-x)*k,(h-H)/2+(cz-z)*k,W,H);
  };
}

export function streetMap(canvas,ctx,book,read,choose){
  const {city,player,nav}=ctx;
  const b=city.meta.bounds,c=canvas.getContext('2d');
  let drawBase,w=1,h=1,x=player.pos.x,z=player.pos.z,k=.233,full=.02,list=[],frame=0,drag=null,multi=false;
  const fingers=new Map();
  const X=a=>w/2+(a-x)*k,Y=a=>h/2+(a-z)*k;
  const from=(a,b)=>({x:x+(a-w/2)/k,z:z+(b-h/2)/k});
  const isVisible=(a,b)=>a>=-10&&b>=-10&&a<w+10&&b<h+10;
  const dot=(x,y,r,color,outline=cream,width=1.8)=>{
    c.fillStyle=color;c.strokeStyle=outline;c.lineWidth=width;
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();if(width)c.stroke();
  };
  const rect=(x,y,w,h,r,color)=>{
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  };
  function pin(p,color=red){
    const u=X(p.x),v=Y(p.z);
    c.beginPath();c.moveTo(u-10,v-18);c.lineTo(u,v);c.lineTo(u+10,v-18);
    c.fillStyle=cream;c.strokeStyle=cream;c.lineWidth=4;c.stroke();
    c.fillStyle=color;c.fill();dot(u,v-21,12,color,cream,2);dot(u,v-21,4,cream,color,0);
  }
  function line(pts,color){
    c.beginPath();c.moveTo(X(pts[0]),Y(pts[1]));
    for(let i=2;i<pts.length;i+=2)c.lineTo(X(pts[i]),Y(pts[i+1]));
    c.strokeStyle=cream;c.lineWidth=7;c.stroke();c.strokeStyle=color;c.lineWidth=4;c.stroke();
  }
  const label=(s,u,v,color=navy,size=12,bg=cream)=>{
    c.font='650 '+size+'px system-ui';c.textAlign='center';c.textBaseline='middle';
    const m=Math.ceil(c.measureText(s).width*.5)+7;
    rect(u-m,v-10,m*2,21,6,bg);
    c.fillStyle=color;c.fillText(s,u,v+.5);
    return m;
  };
  function render(){
    frame=0;if(!canvas.clientWidth)return;
    const info=read();
    c.lineJoin=c.lineCap='round';
    drawBase??=prepare(city);
    drawBase(c,w,h,x,z,k);
    list=[];
    const labels=[];
    if(info.plan){
      for(const r of info.plan.legs)line(r.pts,red);
      for(const [j,g] of info.plan.gates.entries()){
        dot(X(g.x),Y(g.z),j===0?6:4,j===0?teal:navy);
      }
    }else if(nav.route)line(nav.route.pts,navy);
    const groups=k<.155;
    if(groups||info.tab==='areas'&&k<.35){
      for(const d of [...book.districts].sort((a,b)=>Number(priority.has(b.id))-Number(priority.has(a.id)))){
        const u=X(d.x),v=Y(d.z);if(!isVisible(u,v))continue;
        const s=name(d),pinched=k<.059,large=priority.has(d.id);
        const color=book.stops.has(d.id)?teal:navy;
        dot(u,v,large?5:3.6,color);
        list.push({u,v,r:14,item:d,t:'areas'});
        if(pinched&&!large||labels.some(([i,j])=>Math.abs(u-i)<98&&Math.abs(v-j)<22))continue;
        labels.push([u,v]);
        const sign=u>w-130?-1:u<130?1:d.index%2?1:-1;
        c.font='650 12px system-ui';
        const width=Math.ceil(c.measureText(s).width*.5)+7,l=u+sign*(width+10);
        label(s,l,v,navy,12,'#fffcf1eb');
        list.push({u:l,v,rx:width,r:11,item:d,t:'areas'});
      }
    }
    if(!groups){
      const display=info.tab==='shops'?info.matches:book.locations;
      for(const s of display){
        const u=X(s.spawn.x),v=Y(s.spawn.z);if(!isVisible(u,v))continue;
        const won=book.wins.has(keyOf(s));
        if(k<.51)dot(u,v,k<.27?2.8:4,won?teal:navy,cream,1);
        else {
          rect(u-8,v-8,16,16,4.2,cream);
          rect(u-7,v-7,14,14,3.5,won?teal:navy);
          c.fillStyle=cream;c.font='bold 11px system-ui';c.textAlign='center';c.textBaseline='middle';
          c.fillText(won?'✓':'+',u,v);
          if(k>1.55&&!labels.some(([a,b])=>Math.abs(a-u)<112&&Math.abs(b-v)<25)){
            label(s.name,u,v-22,navy,11,'#fffdf0ef');labels.push([u,v]);
          }
        }
        list.push({u,v,r:14,item:s,t:'shops'});
      }
    }
    for(const a of info.events){
      const u=X(a.x),v=Y(a.z);if(!isVisible(u,v)||groups&&info.tab!=='events')continue;
      if(a.placeType==='neighbour'){
        const r=k>.13?8:5;
        dot(u,v,r,info.album.taken.has(a.id)?teal:'#bd452a',cream,1.4);
        dot(u,v-r*.24,r*.232,cream);
        c.fillStyle=cream;c.beginPath();c.arc(u,v+r*.44,r*.42,Math.PI,2*Math.PI);c.fill();
        list.push({u,v,r:r+4,item:a,t:'events'});
        continue;
      }
      if(a.placeType==='print'){
        dot(u,v,k>.25?6.5:k>.09?4:2.5,book.ink.has(a.id)?teal:'#7355a5',cream,k>.1?1:0);
        if(k>.25)dot(u,v,2.4,cream);
        list.push({u,v,r:k>.24?11:5,item:a,t:'events'});
        continue;
      }
      dot(u,v,7,book.found.has(a.id)?teal:'#da6936');
      c.fillStyle=cream;c.font='bold 11px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText('✦',u,v);
      list.push({u,v,r:13,item:a,t:'events'});
    }
    if(info.tab==='landmarks')for(const a of info.landmarks){
      const u=X(a.x),v=Y(a.z);if(!isVisible(u,v))continue;
      dot(u,v,6.5,'#71609f');list.push({u,v,r:14,item:a,t:'landmarks'});
    }
    if(info.job){
      const {from,to}=info.job;
      for(const s of [from,to])label(s===from?'1':'2',X(s.spawn.x),Y(s.spawn.z),cream,14,red);
    }
    if(nav.dest)dot(X(nav.dest.x),Y(nav.dest.z),6.5,teal);
    const p=player.vehicle||player.pos,u=X(p.x),v=Y(p.z);
    if(isVisible(u,v)){
      dot(u,v,18,'#215be134',cream,0);dot(u,v,8,'#225cf0',cream,2);
      c.save();c.translate(u,v);c.rotate(player.yaw);c.fillStyle='#225cf0';
      c.beginPath();c.moveTo(-5,-10);c.lineTo(0,-19);c.lineTo(5,-10);c.fill();c.restore();
    }
    if(info.point&&!info.job&&!info.plan)pin(info.point);
    const len=[10,20,50,100,250,500,1000,2000,5000].filter(a=>a*k<Math.min(w*.26,100)).pop()||10;
    const y=h-23;
    c.fillStyle=navy;c.fillRect(20,y,k*len,2);c.font='bold 11px system-ui';c.textAlign='left';c.fillText(metres(len),20,y-9);
  }
  function queue(){
    x=clamp(x,b.x0,b.x1);z=clamp(z,b.z0,b.z1);k=clamp(k,full,4);
    if(!frame)frame=requestAnimationFrame(render);
  }
  function zoom(f,u=w/2,v=h/2){
    const at=from(u,v);k=clamp(k*f,full,4);
    x=at.x-(u-w/2)/k;z=at.z-(v-h/2)/k;queue();
  }
  function focus(p,scale){x=p.x;z=p.z;if(scale)k=scale;queue();}
  function fit(pts){
    const xs=pts.map(o=>o.x),zs=pts.map(o=>o.z),l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...zs),d=Math.max(...zs);
    focus({x:(l+r)/2,z:(d+t)/2},Math.min(1.6,.79*w/(r-l+45),.74*h/(d-t+45)));
  }
  function resize(){
    if(!canvas.clientWidth)return;
    w=canvas.clientWidth;h=canvas.clientHeight;
    full=Math.min((h-24)/(b.z1-b.z0),(w-24)/(b.x1-b.x0));
    const dpr=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);c.setTransform(dpr,0,0,dpr,0,0);queue();
  }
  function all(){focus({x:(b.x0+b.x1)/2,z:(b.z0+b.z1)/2},full);}
  const pt=e=>{const rect=canvas.getBoundingClientRect();return [e.clientX-rect.left,e.clientY-rect.top];};
  const pinch=()=>{const [a,o]=fingers.values();return Math.max(5,Math.hypot(a[0]-o[0],a[1]-o[1]));};
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);const [u,v]=pt(e);
    fingers.set(e.pointerId,[u,v]);
    if(fingers.size>1){multi=true;drag=null;return;}
    drag={x,z,u,v};multi=false;
  };
  canvas.onpointermove=e=>{
    if(!fingers.has(e.pointerId))return;
    const [u,v]=pt(e),d=multi&&fingers.size>1?pinch():0;
    fingers.set(e.pointerId,[u,v]);
    if(d){zoom(pinch()/d,u,v);return;}
    if(!drag||multi)return;
    const dx=u-drag.u,dz=v-drag.v;if(Math.hypot(dx,dz)>5)drag.moved=true;
    if(drag.moved){x=drag.x-dx/k;z=drag.z-dz/k;queue();}
  };
  canvas.onpointerup=e=>{
    fingers.delete(e.pointerId);
    if(!drag||multi||drag.moved)return;
    const [u,v]=pt(e);drag=null;
    let hit,score=Infinity;
    for(const item of list){
      const dx=Math.abs(u-item.u),dy=Math.abs(v-item.v),d=dx*dx+dy*dy;
      if((item.rx?dx<item.rx&&dy<item.r:d<item.r*item.r)&&d<=score){score=d;hit=item;}
    }
    if(hit)choose(hit.t,hit.item);else choose('point',from(u,v));
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{fingers.delete(e.pointerId);drag=null;};
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-120,120)*.0045),...pt(e));
  },{passive:false});
  canvas.onkeydown=e=>{
    if(e.key==='+'||e.key==='=')zoom(1.7);
    else if(e.key==='-')zoom(.59);
    else if(e.key==='ArrowLeft')x-=102/k;
    else if(e.key==='ArrowRight')x+=102/k;
    else if(e.key==='ArrowUp')z-=102/k;
    else if(e.key==='ArrowDown')z+=102/k;
    else if(e.key==='Enter')choose('point',{x,z});
    else return;
    e.preventDefault();queue();
  };
  return {resize,focus,fit,all,zoom,queue,get center(){return {x,z}}};
}

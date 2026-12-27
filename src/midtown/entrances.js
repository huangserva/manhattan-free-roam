// Work in each frontage's right-handed local frame. +Z faces the street.
// Shift the sliding pair, not the shop, to leave space for the lamp, news
// boxes and little groups of spectators already standing along the block.
const offsets={0:-.35,6:1.16,8:-.64,9:-1.23,11:-1.17,18:1.73,20:-1.23,23:-.82,26:.48};
export function entrance(id,kind){
  const mission=id===1||id===4||id===10;
  // The original brick lot is only 4.57 m deep. The back of Wintergreen
  // must also clear Polar Post around the corner on Fifth Avenue.
  const depth=id<=6||mission?4.323:id===21?3.11:kind==='cinema'?6.32:kind==='stoop'?4.97:5.793;
  const floor=kind==='stoop'?.606:.063;
  const doorX=offsets[id]??0,doorW=kind==='stoop'?1.62:kind==='hotel'?2.39:kind==='cinema'?2.18:id===12?1.72:1.948;
  const desk=mission?-2.754:id===21?-2.03:depth<5?-2.698:kind==='cinema'?-3.793:-3.264;
  return {doorX,doorW,mission,depth,desk,floor};
}

// The brass, timber and glass share the two existing facade draws at rest.
// Change only each moving leaf's range in the position buffer. Always read
// its rest pose, so repeated cycles do not accumulate movement error.
function slider(mesh,[start,middle,end]){
  if(start===end)return;
  const a=mesh.geometry.attributes.position,base=a.array.slice(start,end);
  return offset=>{
    for(let i=start;i<end;i+=3)a.array[i]=base[i-start]+(i<middle?-offset:offset);
    a.clearUpdateRanges();
    a.addUpdateRange(start,end-start);
    a.needsUpdate=true;
  };
}
export function panels(b,glass,layout,colour){
  const {doorX,doorW,floor}=layout,raised=floor>.1;
  const brass=0xbd853e,gold=0xf0ba66,rail=raised?0x351e15:brass;
  const solid=[],clear=[];
  const mark=()=>{solid.push(b.p.length);clear.push(glass.pos.length);};
  for(const side of [-1,1]){
    mark();
    const w=doorW*.5-.006,x=doorX+side*doorW*.25;
    const y1=raised?3.096:2.651,h=y1-floor,y=floor+h*.5;
    // The glass slides on the outside of the fixed mullions and stays
    // behind the lanterns. The old wooden doors slide inside the jamb.
    const z=raised?-.127:.117;
    for(const k of [-1,1]){
      b.box(x+k*(w*.5-.031),y,z,.062,h,.068,rail,.026,.36);
      b.box(x,floor+.057+(k>0?h-.114:0),z,w,.114,.077,colour,-4,.13);
    }
    b.box(x,floor+.904,z,w,.076,.073,colour,-4,.13);
    b.box(x,floor+.071,z+.044,w-.082,.071,.015,brass,.028,.29);
    const handle=x-side*w*.353;
    for(const face of [-1,1]){
      b.tube(handle,floor+.957,z+face*.098,handle,floor+1.416,z+face*.098,.022,gold,.041,.57);
      for(const dy of [.981,1.39])b.tube(handle,floor+dy,z+face*.028,handle,floor+dy,z+face*.098,.018,brass,.03,.42);
    }
    if(raised){
      b.box(x,y,z,w-.061,h-.091,.06,colour,-4,.126);
      for(const face of [-1,1])for(const [dy,height] of [[.488,.612],[1.646,1.289]]){
        b.box(x,floor+dy,z+face*.033,w-.189,height,.038,rail,-4);
        b.box(x,floor+dy,z+face*.056,w-.249,height-.061,.029,colour,-4);
      }
    }else glass.pane(x,y,z,w-.066,h-.168,.3,0);
  }
  mark();
  return (main,panes)=>[slider(main,solid),slider(panes,clear)].filter(Boolean);
}

export const walkOut=2.343;
export function doorway({x,z,c,s,heading},doorX,v,y){
  return {x:x+c*doorX+s*v,z:z-s*doorX+c*v,y,yaw:-heading};
}

export function connect(site,ctx,layout,block,movers,time){
  const {doorX,doorW,depth,desk,floor,mission}=layout;
  const {x,z,c,s,heading,seed,width,player,parent}=ctx;
  const toWorld=(v,y)=>doorway(ctx,doorX,v,y);
  const door=toWorld(0,1.7+floor),spawn=toWorld(walkOut,1.7),counter=toWorld(desk+.954,1.7+floor);
  const range=doorW*.5,half=width*.5-.205;
  function contains(p){
    if(!parent.visible||p.y>3.84||p.y<-.11)return false;
    const dx=p.x-x,dz=p.z-z,v=dx*s+dz*c;
    return v<-.255&&v> -depth+.112&&Math.abs(dx*c-dz*s)<half;
  }
  function atCounter(p){
    if(!contains(p))return false;
    const dx=p.x-counter.x,dz=p.z-counter.z;
    return Math.abs(dx*c-dz*s)<1.18&&Math.abs(dx*s+dz*c)<.68;
  }
  Object.assign(site,{enterable:true,mission,door,spawn,counter,doorX,doorW,depth,floor,contains,atCounter});
  const room={x:door.x,z:door.z,seed,id:site.id,progress:0,gap:0,open(X,Z){
    if(!parent.visible)return false;
    const dx=X-x,dz=Z-z,u=dx*c-dz*s,v=dx*s+dz*c;
    return v> -depth+.107&&v<.18&&Math.abs(u)<half&&(v<-.206||Math.abs(u-doorX)<room.gap-.016);
  }};
  player.colliders.doors.push(room);
  const raised=floor>.1,h=raised?3.096:2.651,plane=raised?-.127:.117;
  const leaves=[-1,1].map(d=>block(raised?'apartment door':'glass door',doorX+d*range*.5,floor,plane,range,h-floor,.097));
  block('lintel',doorX,h,0,doorW+.079,3.83-h,.342);
  ctx.doors.push({room,update(){
    const p=player.pos,dx=p.x-door.x,dz=p.z-door.z;
    const near=player.mode==='walk'&&p.y<4.4&&Math.abs(dx*c-dz*s)<range+.834&&
      dx*s+dz*c> -depth&&dx*s+dz*c<2.45;
    const now=time.value;
    const dt=Math.min(.06,Math.max(0,now-(room.time??now-.03)));room.time=now;
    if((near&&room.progress===1)||(!near&&!room.progress))return;
    room.progress=Math.min(1,Math.max(0,room.progress+(near?1:-1)*dt*3.94));
    const a=room.progress;
    room.gap=range*a*a*(3-2*a);
    for(const move of movers)move(room.gap);
    for(let i=0;i<2;i++){
      const u=(i?1:-1)*(range*.5+room.gap);
      leaves[i].x=door.x+c*u+s*plane;leaves[i].z=door.z-s*u+c*plane;
    }
  }});
}

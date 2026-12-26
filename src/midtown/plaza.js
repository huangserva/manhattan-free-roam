import * as T from 'three';
import {Batch,Bulbs,frame,seeded} from './batch.js';
import {avenueYaw} from './sites.js';
import {parts} from './elevation.js';
import {Glass} from './glasshouse.js';
import {print} from './printshop.js';
import {carMaterial} from '../shaders.js';
import {grid} from '../xmas-circuit.js';

// Keep the project's Tripo tower. Its narrow spire does not include the
// surrounding four OSM podium volumes. Follow the actual northern setbacks.
const stone=0xc3b9a6,trim=0xdbceae,slate=0x374143,copper=0x70502d,bronze=0xbb8644,
      back=0x161f22,bulb=0xffd897,gold=0xf6b857;
function podium(parent,kit,field,props){
  const [X,,Z]=grid(-102.795,28.995,0);
  const a=avenueYaw+Math.PI-Math.atan2(.55,139.67),s=Math.sin(a),c=Math.cos(a);
  const base=frame(parent,X,0,Z,a);base.name='Rockefeller Plaza • W 50 entrance';
  const block=(x,y,z,w,h,d,label='Plaza stonework')=>{
    field.box(label,X+c*x+s*z,y,Z-s*x+c*z,w,h,d,a,parent);
  };
  const random=seeded(5345),bay=139.67/24;
  // All six podium slabs meet. Keep the blocker inside their opaque cores,
  // behind the window displays, and inset it at the ends and coping.
  const coreZ=-4.512,coreDepth=5.49,coreHeight=9.96;
  const plane=coreZ+coreDepth/2-.04;
  parent.userData.podium={x:X+s*plane,z:Z+c*plane,c,s,half:12*bay-.08,height:coreHeight-.08};
  const sm=[];
  for(let index=0;index<6;index++){
    const dx=(index-2.5)*4*bay,root=frame(base,dx,0,0);
    const b=new Batch(),f=new Batch(),l=new Bulbs(),glass=new Glass(),inside=new Glass();
    const half=bay*2,port=index===1||index===4;
    const casing=(x,y,z,w,h,d,col=stone)=>b.box(x,y,z,w,h,d,col,-3);
    const metal=(x,y,z,w,h,d,col=copper,emission=.013)=>b.box(x,y,z,w,h,d,col,emission,.29);
    const glow=(x,y,z,w,h,d,col=bulb,emission=.91)=>b.box(x,y,z,w,h,d,col,emission,.06);
    // Deep slab, roof snow, granite plinth and a reveal below the cap.
    casing(0,coreHeight/2,coreZ,4*bay,coreHeight,coreDepth);
    casing(0,9.24,-.972,4*bay,1.326,2.171);
    casing(0,9.78,.156,4*bay,.335,.248,trim);
    b.box(0,9.987,-3.474,4*bay,.028,7.506,0xd3dfea);
    casing(0,.126,-.804,4*bay,.245,1.807,0x57575b);
    for(const edge of [-1,1])casing(edge*(half-.131),4.89,-.91,.264,9.77,2.143);
    for(const v of [8.807,9.009,9.556])metal(0,v,.157,4*bay,.057,.114,bronze);
    for(let i=0;i<=4;i++){
      const x=bay*(i-2);
      if(i===4&&index!==5)continue;
      const front=(port&&i>0&&i<4);
      const z=front?.242:.15,span=front?1.23:1.052;
      casing(x,4.782,-.682,span,9.53,1.604);
      casing(x,4.831,z,span-.176,9.36,.163,trim);
      for(let j=-2;j<=2;j++)f.box(x+j*.121,5.071,z+.092,.042,7.99,.04,0xd8c3a3,-3);
      casing(x,.32,z-.021,span+.025,.633,.431,0x8b8177);
      metal(x,.712,z+.083,span-.156,.048,.224);
      block(dx+x,.016,z,span,9.52,.461);
      const height=front?2.377:1.506,y=front?5.227:3.389;
      metal(x,y,z+.281,.452,height+.158,.327,slate);
      glow(x,y,z+.403,.347,height-.093,.232,bulb,front?1.14:.756);
      for(const u of [-1,1]){
        f.box(x+u*.121,y,z+.539,.027,height,.035,bronze,0,.35);
        f.box(x,y+u*height*.487,z+.337,.528,.099,.521,bronze,.063,.35);
      }
      block(dx+x,y-height*.5,z+.36,.52,height+.151,.52,'Sconce');
      l.dot(x,y,z+.526,.841,.563,0xffae54);
    }
    for(let j=0;j<4;j++){
      const x=bay*(j-1.5),width=bay-1.028,entry=port&&(j===1||j===2);
      const shelf=entry?.234:.582;
      // The public boundary is the bronze door, not an invisible wall in
      // front of it. The lobby extends inwards behind the actual glass.
      metal(x,shelf/2,-.086,width,shelf,.291,entry?bronze:slate);
      for(const [v,h] of [[4.38,.242],[5.04,.201],[8.45,.239]])metal(x,v,-.049,width,h,.273,slate);
      metal(x,4.707,-.128,width,.612,.246,0x213638);
      for(let k=0;k<15;k++){
        const sx=x+(k-7)*.296;
        f.box(sx,4.695,.019,.064,.448,.112,bronze,.061,.21);
        if(k%3===1)f.box(sx,4.696,.097,.161,.161,.04,gold,.186,.27,[0,0,.7854]);
      }
      for(const side of [-1,1]){
        metal(x+side*width*.475,4.414,-.054,.13,8.2,.194,bronze);
        b.box(x+side*width*.48,2.19,-.89,.24,4.08,1.68,0x52402c,.036);
      }
      // Upper light and central fan pattern.
      inside.pane(x,6.711,-.156,width,3.21,random(),.161+random()*.47);
      for(let k=-2;k<=2;k++){
        const u=x+width*k*.185;
        metal(u,6.734,-.044,.068,3.245,.152,bronze);
        f.box(u,6.725,.041,.018,3.236,.024,gold,.062,.36);
      }
      for(const y of [5.724,7.263,7.584])metal(x,y,-.026,width,.072,.141);
      if(j%2===index%2||entry){
        for(let k=-5;k<=5;k++){
          const vx=x+Math.sin(k*.252)*2.091,vy=5.514+Math.cos(k*.252)*2.567;
          f.tube(x,5.192,.048,vx,vy,.047,.022,bronze,.107,.26,7);
        }
        b.tube(x,5.382,.062,x,5.382,.149,.382,bronze,.052,.29,24);
        b.tube(x,5.382,.142,x,5.382,.161,.318,gold,.478,.29,24);
      }
      const bright=entry||random()>.16;
      for(const side of [-1,1]){
        const bg=x+side*width*.217;
        inside.pane(bg,2.315,-1.692,width*.448,3.852,random(),bright?.63+random()*.42:.13);
        for(let t=-1;t<=1;t++)metal(bg+.324*t,3.802,-1.078,.033,.571,.037);
        glow(bg,3.436,-1.059,.991,.156,.472,bulb,bright?1.128:.237);
        metal(bg,3.548,-1.059,1.021,.059,.521);
        if(bright)l.dot(bg,3.373,-.967,.28,.46,gold);
      }
      const count=entry?4:3;
      const sub=(width-.188)/count;
      for(let k=0;k<count;k++){
        const u=x+(k-(count-1)*.5)*sub;
        glass.pane(u,(shelf+4.28)*.5,-.024,sub,4.28-shelf,random(),0);
        metal(u+sub/2,2.264,.018,.065,3.979,.098,bronze);
        if(entry){
          metal(u,1.08,.046,sub,.083,.118);
          metal(u,2.899,.042,sub,.14,.113,bronze);
          f.tube(u+.224,1.18,.195,u+.224,2.032,.195,.028,gold,.019,.6,9);
          for(const y of [1.168,2.03])f.tube(u+.224,y,.08,u+.224,y,.195,.029,gold,.026,.42,9);
        }
      }
      if(!entry){
        // Set back the plinth and backlight alternate art panels.
        casing(x,.75,-.686,width-.276,.361,1.225,0x685b4d);
        glow(x,.944,-.611,width-.422,.043,.615,gold,.73);
        const sign=props.get(['xmas_gift_box_hd.glb','xmas_wreath_hd.glb','xmas_nutcracker_hd.glb','xmas_star_ball_hd.glb'][(j+2*index)%4]);
        if(sign){
          let mat=kit.models.get(sign.file);
          if(!mat){mat=carMaterial(sign.map,.21,.597,0,sign.bump);kit.models.set(sign.file,mat);}
          const size=Math.min(1.929/sign.size.y,1.34/sign.size.z,2.54/sign.size.x);
          const mesh=new T.Mesh(sign.geo,mat);
          mesh.name='Meshy • '+sign.file;mesh.position.set(x,.972,-.818);mesh.rotation.y=-.026;mesh.scale.setScalar(size);
          root.add(mesh);sm.push([mesh,dx+x,42]);
        }
      }
      block(dx+x,.023,-.026,width,8.544,.182,'Plaza glazing');
    }
    if(port){
      // A cantilevered porte-cochère, lobby address and upright blades.
      const canopyW=bay*2+.523;
      metal(0,3.917,1.443,canopyW,.307,3.174,0x18292e);
      block(dx,3.756,1.469,canopyW,.397,3.238,'Brass portico');
      for(const z of [.576,1.19,1.8,2.43,2.962])glow(0,3.747,z,canopyW-.23,.041,.058,bulb,1.176);
      for(const y of [3.843,3.977,4.064])glow(0,y,3.052,canopyW,.042,.041,gold,.611);
      for(const side of [-1,1]){
        const u=side*(bay-.489);
        b.tube(u,3.987,2.828,u,7.61,.109,.043,bronze,.015,.38,9);
        for(let k=0;k<6;k++)block(dx+u,4.02+k*.596,2.621-k*.448,.116,.723,.536,'Stay');
        glow(u,3.956,3.147,.71,.354,.126,gold,.685);
      }
      metal(0,4.656,3.034,7.523,1.212,.118,0x112328);
      block(dx,4.028,3.042,7.592,1.272,.207,'Portico sign');
      print(kit,root,'plaza',0,4.676,3.115,7.4,1.16,0,.61,[1024,160]);
    }
    parts(b,root,kit,'Plaza • travertine, bronze and ribbed glass');
    const ornament=parts(f,root,kit,'Deco details',false,false);sm.push([ornament,dx,57]);
    glass.build(root,kit.shop,true);inside.build(root,kit.rooms);l.build(root,.62,.72);
  }
  return eye=>{for(const [o,x,r] of sm)o.visible=(X+x*c-eye.x)**2+(Z-x*s-eye.z)**2+eye.y*eye.y<r*r;};
}
function setback(parent,kit,e0,e1,n,y,cap,bays){
  const rng=seeded(1968-Math.round(11*e0));
  const [X,,Z]=grid((e0+e1)*.5,n,0);
  const root=frame(parent,X,0,Z,avenueYaw+Math.PI);
  const w=e1-e0,b=new Batch(),g=new Glass();
  const bay=w/bays;
  const floors=Math.max(2,Math.round((cap-y)/3.22)),h=(cap-y)/floors;
  const skin=n<20?.57:n-14;
  const wall=(x,y,z,w,h,d,col=stone)=>b.box(x,y,z,w,h,d,col,-3);
  wall(0,(cap+y)/2,-skin*.5-.236,w,cap-y,skin);
  for(const edge of [-1,1])wall(edge*(w/2-.058),(cap+y)*.5,-skin*.5,.124,cap-y,skin);
  for(let i=0;i<=bays;i++){
    const x=i*bay-w/2;
    const rib=i%4===0;
    wall(x,(cap+y)/2,-.073,rib?.623:.314,cap-y,.385,rib?trim:stone);
    if(rib){
      for(const d of [-1,1])wall(x+d*.237,(cap+y)/2,.113,.072,cap-y,.085,stone);
      b.box(x,y+.411,.133,.237,.64,.174,0xeeb963,.426,.12);
    }
  }
  for(let j=0;j<floors;j++){
    let streak=0;
    const cy=y+(j+.5)*h;
    b.box(0,cy-h*.5+.488,-.11,w,.98,.23,slate,.008,.13);
    b.box(0,cy-.5*h+.14,-.003,w,.118,.113,0x72624c,.014,.31);
    b.box(0,cy+.5*h-.141,-.11,w,.291,.23,slate,.011,.12);
    for(let i=0;i<bays;i++){
      const x=(i+.5)*bay-w/2;
      let on=rng()<.351&&streak<2;
      streak=on?streak+1:0;
      g.pane(x,cy+.33,-.128,bay-.102,h-.971,rng(),on?.37+rng()*.643:.022+rng()*.075);
      b.box(x,cy+.381,-.016,.059,h-1.014,.098,slate,.016,.116);
      b.box(x,cy-.258,-.024,bay-.11,.081,.103,slate,.016,.135);
    }
  }
  wall(0,cap-.17,.019,w,.291,.293,trim);
  b.box(0,cap,-skin*.5+.036,w,.037,skin+.252,0xc4cfe3);
  parts(b,root,kit,'30 • stepped limestone gallery',true,true);g.build(root,kit.rooms);
}
export function northPlaza(parent,kit,field,props){
  const c=podium(parent,kit,field,props);
  // Keep the rooftop heights and traffic free space of the original map.
  setback(parent,kit,-168.03,-132,24.27,10,43,16);
  setback(parent,kit,-132,-95.88,24.27,10,43,16);
  setback(parent,kit,-95.88,-70.41,24.28,10,40,12);
  setback(parent,kit,-70.41,-46.20,24.31,10,20,11);
  setback(parent,kit,-172.78,-168.03,24.24,10,70,2);
  setback(parent,kit,-193.66,-172.78,22.62,11.4,70,10);
  // The narrow upper return blends into the unchanged model above.
  setback(parent,kit,-70.41,-46.30,15.48,20,45,11);
  setback(parent,kit,-46.30,-35.97,15.56,10,45,5);
  return c;
}

// The 3.4 m returns on each side of the arch belong to separate OSM
// polygons. A recessed playbill, leaded window and fluted pier close the gap.
export function fifthReturn(root,kit,ctx,id){
  const width=ctx.width,b=new Batch(),light=new Bulbs(),f=new Glass(),rng=seeded(id+415);
  b.box(0,9.98,-.342,width,19.97,.467,0xc4b395,-3);
  for(const side of [-1,1]){
    b.box(side*(width*.5-.28),9.925,.06,.552,19.85,.41,0xd4c6ae,-3);
    b.box(side*(width*.5-.28),1.91,.184,.581,3.814,.287,0x43635f,.029,.33);
    for(let v=-1;v<2;v++)b.box(side*(width*.5-.29)+v*.117,11.87,.279,.063,15.217,.095,trim,-3);
    b.box(side*(width*.5-.28),2.48,.387,.178,1.07,.167,bulb,.933,.22);
    light.dot(side*(width*.5-.28),2.43,.481,.358,.662,gold);
    for(const y of [1.937,3.044])b.box(side*(width*.5-.28),y,.417,.28,.085,.285,bronze,.03,.28);
  }
  b.box(0,1.961,.031,width-.944,3.88,.202,0x182422,.012,.21);
  b.box(0,1.979,.145,1.915,2.833,.092,bronze,.114,.23);
  print(kit,root,id%2?'holiday':'poster',0,1.976,.193,1.806,2.73,0,.29,[512,832]);
  b.box(0,3.902,.173,width,.256,.461,stone,-3);
  for(let j=0;j<5;j++){
    const y=5.61+j*3.112;
    f.pane(0,y,.016,width-1.091,2.392,rng(),rng()>.437?.78:.058);
    b.box(0,y,.034,.102,2.413,.073,slate,.047,.23);
    b.box(0,y+.491,.056,width-1.1,.06,.084,slate,.047,.23);
    b.box(0,y-1.472,.103,width-1.063,.62,.303,slate,.014,.27);
    for(let k=-4;k<=4;k++)b.box(k*.214,y-1.414,.269,.078,.36,.053,bronze,.086,.37);
  }
  b.box(0,19.55,.079,width,.85,.498,stone,-3);
  b.box(0,19.938,.164,width,.12,.504,trim,-3);
  parts(b,root,kit,'Fifth Avenue • playbill');
  f.build(root,kit.rooms);light.build(root,.45,.77);
  ctx.field.box('Fifth Avenue • column',ctx.x+.122*ctx.s,0,ctx.z+.122*ctx.c,width,20,.526,ctx.heading,ctx.parent);
}

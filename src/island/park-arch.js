// A ride underneath 230 Park. Two alcoves for people, two road arches,
// a transverse turning hall and a clock over the north door. The arcade's
// animated brass railway is a fictional installation made for the game.
import {Vector4,Group} from 'three';
import {Kit,signAtlas,PI,bronze,gold,ivory,rim} from './icons-kit.js';
import {openings,ranges,back,north,south,site,place,local,end} from './park-arch-plan.js';
import {archMaterial} from './park-arch-stone.js';
import {upperCity} from './park-arch-tower.js';

const lime=0xcbbba6,pale=0xe5dac5,warm=0xffc679,stone=0xafa090,
  base=0x75665c,frame=0x3a3026,ink=0x24363b,bronzeDark=0x56412f,slate=0x423932;
const sides=[-1,1],centre=6.12;

function edge(k,w,y,bright=false){
  for(const [off,d,h,c] of [[-.27,.21,.133,base],[-.10,.39,.19,pale],[.154,.48,.272,lime],[.345,.52,.077,pale]]){
    k.box(0,y+off,d*.41,w,h,d,c,bright?.13:.045,8);
  }
}
function pane(k,w,h,y,d,columns,rows){
  // Gilded bronze shopfront. The reflection is sampled in street space.
  k.box(0,y,d,w+.14,h+.21,.14,frame,.017,.06);
  k.panel([[-w*.5,y-h*.5,d+.074],[w*.5,y-h*.5,d+.074],
     [w*.5,y+h*.5,d+.074],[-w*.5,y+h*.5,d+.074]],ink,0,10);
  for(let j=0;j<=columns;j++){
    const x=w*(j/columns-.5);
    k.box(x,y,d+.102,j===0||j===columns?.157:.047,h+.12,.115,bronzeDark,.038,.29);
  }
  for(let i=0;i<=rows;i++){
    k.box(0,y+h*(i/rows-.5),d+.117,w+.183,i===0||i===rows?.135:.061,.115,bronze,.021,.32);
  }
}
function lobby(k){
  // 46th Street bas-relief surrounds. Only the two flanking pedestrian
  // passages are playable. The central lobby is behind its glass.
  pane(k,5.83,8.82,4.65,.053,5,6);
  pane(k,4.42,2.02,11.675,.04,4,1);
  for(const sign of sides){
    const x=sign*3.516;
    k.box(x,4.775,.227,.87,9.56,.462,pale,.118,8);
    k.box(x,4.71,.487,.534,8.5,.082,lime,.05,8);
    k.box(x,4.68,.542,.23,8.31,.05,stone,.026,8);
    k.box(sign*2.54,11.68,.137,.51,2.71,.365,pale,.1);
    k.box(sign*1.12,1.333,.253,.066,2.44,.116,gold,.25,.48);
    k.close(()=>{
      k.box(x,9.056,.31,1.28,.46,.71,lime,.06);
      k.box(x,.44,.25,1.16,.89,.67,base,.048);
      k.box(sign*1.12,1.164,.358,.077,.612,.071,gold,.317,.57);
      for(let j=0;j<8;j++){
        const a=PI*j/13;
        const X=sign*(4.86+Math.cos(a)*1.25),y=11.12+Math.sin(a)*2.335;
        k.sphere(X,y,.22,.29,.279,.164,pale,.111,8,7);
      }
      k.pipe([sign*4.97,6.3,.41],[sign*5.67,11.71,3.44],.041,bronze,.08,.51);
      k.pipe([sign*4.97,6.3,.068],[sign*4.97,6.3,.405],.353,bronze,.04,.43,16);
      k.sphere(sign*5.67,11.71,3.44,.114,.143,.114,gold,.241,.4);
      // Woven station colours on the diagonal flag staffs.
      for(let i=0;i<9;i++){
        const flag=(s,t)=>[sign*(5.64-.263*s+.22*Math.sin(s*4+t)),11.42-2.56*s-.78*t,3.29-1.43*s+1.7*t+.11*Math.sin(t*8+s*3)];
        k.panel([flag(i/9,0),flag(i/9,1),flag((i+1)/9,1),flag((i+1)/9,0)],i===7||i===1?gold:0x1a5763,.168);
      }
    });
  }
  for(const [y,w] of [[9.58,8.4],[10.29,6.44],[13.03,6.52]])edge(k,w,y,true);
  k.box(0,.23,.154,5.997,.291,.146,bronze,.02,.26);
  k.label(0,3.1,.31,4.424,.403,'230   PARK   AVENUE','#ffdc9b','#32291f');
}

function bays(k,w){
  // A street rhythm of paired, individually transomed windows.
  const n=Math.round(w/4.75),step=w/n;
  for(let i=0;i<n;i++){
    const x=(i-(n-1)*.5)*step;
    k.at(x,0,0,()=>{
      pane(k,step-.897,3.82,2.37,.027,3,2);
      pane(k,step-1.24,3.25,7.64,.027,3,2);
      k.box(0,4.49,.152,step-.5,.32,.38,pale,.05,8);
      k.box(0,4.81,.16,step-.56,.49,.29,ink,.056,.14);
      k.box(0,5.39,.098,step-.41,.31,.31,bronze,.043,.23);
      k.box(0,5.865,.179,step-.8,.221,.493,pale,.112,8);
      k.box(0,9.366,.117,step-.54,.282,.35,pale,.063,8);
      k.box(step*.5-.088,5.35,.049,.295,10.48,.323,lime,.131,8);
      k.close(()=>{
        for(const s of sides){
          k.box(s*(step*.5-.31),2.38,.144,.182,4.31,.273,pale,.094,8);
          k.box(s*(step*.5-.46),7.51,.133,.12,3.53,.23,stone,.121,8);
        }
        k.label(0,4.812,.316,step-.77,.384,['STATIONERY','230  PARK','EAST  GALLERY','NEWS & PRINT','THE  ARCHIVE'][i%5],'#fce6bb','#2b3430','bold 75px Georgia');
      });
    });
  }
  const top=11.15;
  edge(k,w-.03,10.29);
  edge(k,w,15.53);
  for(let i=0;i<n;i++)k.at((i-(n-1)*.5)*step,0,0,()=>{
    k.box(0,top+1.74,.041,step-1.004,3.79,.11,stone,.04,8);
    pane(k,step-1.392,2.998,top+1.71,.077,3,2);
  });
}

// Spandrels are cut to the curves, not black circles on a rectangular
// face. The same opening runs to the rear turning hall.
function portal(k,r,H,road,z0,z1,rear=false){
  const N=road?30:16;
  const point=(i,R,z)=>[R*Math.cos(PI*i/N),H+R*Math.sin(PI*i/N),z];
  const A=rear?z1:z0,B=rear?z0:z1,dz=rear?1:-1;
  for(let i=0;i<N;i++){
    const a=point(i,r,A),b=point(i+1,r,A);
    k.panel([a,b,[b[0],15.822,A],[a[0],15.822,A]],lime,.125,8);
    k.panel([a,b,point(i+1,r,B),point(i,r,B)],road?0xbfae94:0xb4a07b,0,11+(road?.081:.037));
    if(!rear){
      const c=point(i,r,B),d=point(i+1,r,B);
      k.panel([c,d,[d[0],15.821,B],[c[0],15.821,B]],stone,.19,8);
    }
    for(const [inner,outer,depth,colour] of [[-.034,.095,.164,pale],[.095,.285,.102,i%2===1?lime:stone],[.285,.35,.149,pale]]){
      const z=A+dz*depth;
      k.panel([point(i,r+inner,z),point(i+1,r+inner,z),
        point(i+1,r+outer,z),point(i,r+outer,z)],colour,.12);
      k.panel([point(i,r+inner,z),point(i+1,r+inner,z),point(i+1,r+inner,A),point(i,r+inner,A)],colour,.086);
    }
  }
  k.box(0,H+r+.254,A+dz*.12,road?.866:.56,road?.84:.51,.4,pale,.174,8);
  for(const s of sides){
    k.box(s*(r+.13),H*.5,A+dz*.064,.26,H,.237,pale,.056,8);
    k.box(s*(r+.206),H,A+dz*.099,.557,.227,.4,pale,.075);
  }
  if(rear)return;
  // Repeated ribs and paired sconces. Keep the walls clear of the rider.
  for(let m=0;m<=7;m++){
    const z=-23+6*m;
    if(z>end)break;
    if(road||m%2===0)k.close(()=>{
      for(let i=0;i<N;i++)
        k.panel([point(i,r-.04,z-.064),point(i+1,r-.04,z-.064),
          point(i+1,r-.04,z+.064),point(i,r-.04,z+.064)],0x756246,.112,.064);
    });
    for(const s of sides){
      const x=s*(r-.104),y=road?4.52:3.09;
      k.box(x,y,z,.226,1.36,.381,frame,.014,.12);
      k.box(x-s*.073,y,z,.254,.979,.329,warm,1.277);
      k.close(()=>{
        for(const t of sides)k.box(x-s*.072,y+t*.51,z,.304,.092,.448,bronze,.04,.29);
        k.box(x-s*.204,y,z,.048,1.05,.054,bronze,.04,.37);
      });
      if(!road)k.at(s*(r-.024),z+1.86,-s*PI/2,()=>{
        pane(k,2.943,2.13,1.937,.0,3,2);
      });
    }
  }
  for(const s of sides){
    const z=(north+end)*.5,d=end-north;
    for(const [y,h,c] of [[.31,.62,base],[.68,.082,bronze],[H-.06,.15,stone],[H+.08,.11,gold]]){
      k.box(s*(r-.048),y,z,.104,h,d,c,c===gold?.362:.086,.11);
    }
    if(road)k.box(s*(r-.056),.836,z,.062,.035,d,0xffc17b,1.32);
  }
}

// In the miniature, the engine runs toward +X. Stops inside the two
// wings conceal the ends of the track. Its wheelsets share one geometry.
function train(mat){
  const unit=new Kit({x:0,z:0,angle:0,n:'Park Avenue Limited'},null,mat);
  const steel=0x342f29,red=0xd14228,green=0x30574b;
  unit.box(0,.373,0,4.19,.202,.913,steel);
  unit.box(0,.521,0,4.25,.166,.926,red,.19);
  unit.pipe([-1.25,.938,0],[1.79,.938,0],.463,green,.435,.141,16);
  for(let i=-2;i<5;i++){
    const x=i*.464-.131;
    unit.pipe([x,.938,0],[x+.063,.938,0],.471,gold,.67,.391,16);
  }
  unit.box(-1.47,.972,0,1.14,.87,.974,green,.415,.15);
  unit.box(-1.47,1.216,0,.826,.405,1.022,warm,2.31);
  unit.box(-1.47,1.527,0,1.353,.151,1.087,gold,.537,.32);
  unit.round(1.257,1.31,0,.127,.392,steel,.23,.17,10,1.65);
  unit.round(1.257,1.681,0,.248,.124,gold,.411,.391,10);
  unit.round(.287,1.296,0,.159,.22,gold,.41,.47,10);
  unit.box(1.904,.483,0,.508,.38,1.03,red,.384);
  unit.sphere(1.878,1.132,0,.136,.186,.207,warm,2.4);
  const axle=[1.566,.517,-.404,-1.46];
  for(let j=1;j<4;j++){
    const x=-j*4.416;
    unit.box(x,.32,0,4.478,.115,.357,steel);
    unit.box(x,.78,0,4.17,.895,.95,j===3?0x923d2d:green,.434,.19);
    unit.box(x,.535,0,4.192,.093,.98,gold,.52,.14);
    unit.box(x,1.316,0,4.281,.167,1.03,0x914f31,.33,.278);
    unit.box(x,1.234,0,4.273,.055,1.05,gold,.991);
    for(let a=-3;a<=3;a++){
      unit.box(x+a*.536,.973,0,.419,.419,.973,a===j-2?0xf39b4e:0xffdb81,1.64);
    }
    axle.push(x-1.28,x+1.28);
  }
  const root=unit.build().root;
  const wheel=new Kit({x:0,z:0,angle:0,n:'Driving wheel'},null,mat);
  wheel.pipe([0,0,-.502],[0,0,.502],.264,frame,.124,.28,14);
  wheel.pipe([0,0,-.52],[0,0,-.507],.238,gold,.311,.38,14);
  wheel.pipe([0,0,-.53],[0,0,-.52],.177,red,.173,.157,14);
  for(let i=0;i<3;i++){
    const dx=.188*Math.cos(i*PI/3),dy=.188*Math.sin(i*PI/3);
    wheel.pipe([-dx,-dy,-.543],[dx,dy,-.543],.018,pale,.25,.18,5);
  }
  wheel.pipe([.081,.119,-.585],[.081,.119,-.546],.051,rim,.49,.38,8);
  const spin=wheel.build().root;
  const wheels=axle.map(x=>{
    const m=spin.getObjectByName('Structure').clone();
    m.position.set(x,.268,0);root.add(m);return m;
  });
  const crank=new Kit({x:0,z:0,angle:0,n:'Connecting rod'},null,mat);
  crank.box(0,0,0,3.127,.074,.044,rim,.4,.33);
  const coupling=crank.build().root;
  root.add(coupling);
  root.visible=false;
  function update(age,reduced){
    root.visible=age>=0&&age<10.75;
    if(!root.visible)return;
    const run=reduced?25:7.33*age;
    root.position.set(-22+run,14.488,-27.077);
    const a=-run/.265;
    for(const w of wheels)w.rotation.z=a;
    coupling.position.set(.047+.081*Math.cos(a)-.119*Math.sin(a),
      .268+.081*Math.sin(a)+.119*Math.cos(a),-.591);
  }
  return {root,update};
}

function clock(k){
  function disc(y,z,r,d,c,l,m){
    k.pipe([0,y,z],[0,y,z+d],r,c,l,m,48);
  }
  const Y=19.44;
  disc(Y,.239,2.097,.546,bronzeDark,.197,.29);
  disc(Y,.788,2.012,.078,gold,.47,.42);
  disc(Y,.87,1.879,.09,slate,.07,.27);
  disc(Y,.963,1.743,.041,0xf9dfaf,1.03,.058);
  for(let i=0;i<60;i++)k.close(()=>{
    const a=PI*i/30,thick=i%5===0;
    const rad=thick?1.497:1.658;
    const tip=t=>[Math.sin(a)*t,Y+Math.cos(a)*t,1.037];
    k.pipe(tip(rad-(thick?.164:.063)),tip(1.701),thick?.042:.014,frame,.01,.04,5);
  });
  for(const sign of sides){
    for(let j=0;j<5;j++){
      const x=sign*(2.27+j*.606),y=17.417+.087*(4-j)**2;
      k.pipe([x,y,.54],[x+sign*.615,y+.378,.648],.188,gold,.228,.205,7,.16);
      k.pipe([x,17.25,.522],[x,y+.124,.522],.23,pale,.071,8,10,.718);
    }
    for(let i=0;i<8;i++){
      const a=(i+.3)*.183;
      k.sphere(sign*Math.cos(a)*2.178,Y+Math.sin(a)*2.179,.602,.206,.223,.155,gold,.235,.283,8);
    }
  }
  k.sphere(0,21.932,.432,.31,.483,.213,gold,.508,.28,10);
  k.box(0,17.19,.468,10.28,.358,.856,pale,.103,8);
  k.box(0,17.476,.46,4.01,.214,.684,bronze,.16,.39);
}

function hands(mat){
  const hub=new Group();
  hub.position.set(centre,19.44,north-1.088);
  hub.rotation.y=PI;
  const pieces=[1.04,1.51].map((r,i)=>{
    const m=new Kit({x:0,z:0,angle:0,n:'Clock hand'},null,mat);
    m.box(0,r*.365,i*.124,i?.091:.157,1.239*r,.076,0x241f1b,.02,.069);
    m.pipe([0,0,i*.124],[0,0,i*.124+.074],i?.112:.172,i?gold:bronze,.13,.34,12);
    const hand=m.build().root;
    hub.add(hand);return hand;
  });
  function set(minutes){
    pieces[0].rotation.z=-PI*minutes/360;
    pieces[1].rotation.z=-PI*minutes/30;
  }
  return {hub,set};
}

function lower(k){
  // Five masonry piers in each elevation. Keep the turnouts under
  // the rear gallery open, including enough room for a turning bus.
  for(const [i,[l,r]] of ranges.entries()){
    const start=i===0||i===4?-south:north;
    const w=r-l,x=.5*(l+r);
    k.box(x,7.912,(start+end)/2,w,15.824,end-start,lime,.104,8);
    k.box(x,.426,(start+end)/2,w+.094,.871,end-start+.064,base,.07,8);
    const [a,b]=back[i];
    k.box((a+b)*.5,7.913,(south+29.20)/2,b-a,15.826,south-29.20,lime,.12,8);
    if(i===0||i===4){
      k.at(x,start,PI,()=>bays(k,w-.24));
      const sign=i?1:-1;
      k.at(52*sign,(end-south)*.5,sign*PI*.5,()=>bays(k,end+south-.3));
      k.at((a+b)*.5,south,0,()=>bays(k,b-a-.34));
    }
  }
  // The twin vehicle vaults are continuous to the south hall.
  for(const {x,r,spring,road} of openings){
    k.at(x,0,0,()=>{
      portal(k,r,spring,road,north,end);
      portal(k,r,road?5.47:4.77,road,29.20,south,true);
    });
  }
  // Truss over the cross street, carried by the low southern piers.
  k.box(0,13.336,23.33,104,4.94,13.38,stone,.146,8);
  for(let i=-7;i<=7;i++){
    const x=7.26*i;
    k.box(x,10.6,23.12,.54,.54,12.96,slate,.06,.218);
    k.box(x,10.366,23.12,.67,.11,13.12,frame,.102,.231);
    for(const z of [19,27]){
      k.box(x,9.98,z,.68,.49,.728,frame,.069,.22);
      k.box(x,9.816,z,.592,.336,.581,warm,1.371);
    }
  }
  k.box(0,16.116,0,104,.622,52.04,lime,.076,8);
  for(const sign of sides){
    const l=sign===1?30.60:-52,r=sign===1?52:-16.91;
    k.box((l+r)/2,16.114,-27.93,r-l,.622,4.18,lime,.094,8);
    k.box(43.63*sign,9.441,29.712,16.672,2.917,.616,pale,.072,8);
    k.box(sign*51.747,9.496,23.021,.494,2.899,12.733,lime,.087,8);
    k.box(43.75*sign,8.068,29.912,16.13,.234,.376,bronze,.082,.27);
  }
  k.box(0,16.116,28,104,.622,4.044,lime,.053,8);
  k.at(centre,north,PI,()=>{
    lobby(k);
    k.box(0,15.752,.136,39.261,1.654,.404,lime,.18,8);
    edge(k,42,16.969,true);
    k.box(0,16.162,.408,34.472,.897,.164,stone,.19,8);
    k.label(0,16.236,.495,23.782,.816,'T H E   H E L M S L E Y   B U I L D I N G','#ffe3a2','transparent','bold 81px Georgia');
    for(const s of sides)k.label(15.332*s,16.236,.495,1.849,.743,'230','#ffe7cd','transparent','bold 77px Georgia');
    for(const y of [14.21,14.446]){
      k.box(0,y,1.1,49,.086,1.23,bronze,.19,.32);
      k.box(0,y,1.742,48,.068,.06,gold,.624,.431);
    }
    k.close(()=>{
      for(let i=-43;i<=43;i++){
        k.box(i*.445,16.747,.45,.25,.199,.276,ivory,.146);
        if(!(i%3))k.box(i*.445,14.149,.879,.093,.231,1.267,frame,.161,.31);
      }
    });
    clock(k);
  });
  k.at(centre,south,0,()=>{
    lobby(k);
    edge(k,39.9,16.52,true);
    k.label(0,14.384,.413,10.81,.811,'G R A N D   C E N T R A L','#ffdb9a','#1a3932');
  });
}

export function buildArch(plan){
  const dispatch=new Vector4(-1,0,0,0);
  const mat=archMaterial(dispatch);
  const k=new Kit({x:0,z:0,angle:0,id:'helmsley',n:'Park Avenue'},null,mat,signAtlas());
  k.at(site.x,site.z,-site.angle,()=>{
    lower(k);upperCity(k);
  });
  const {root,near}=k.build(),mesh=root.getObjectByName('Structure');
  const shape=mesh.geometry;
  shape.computeBoundingBox();
  mesh.name='helmsley';mesh.userData.portraitBounds=shape.boundingBox.clone();
  const stage=new Group();
  stage.position.set(site.x,0,site.z);stage.rotation.y=-site.angle;
  const engine=train(mat),pair=hands(mat);
  stage.add(engine.root,pair.hub);near.add(stage);
  pair.set(608);

  function approach(eye){
    if(!eye||!Number.isFinite(eye.x+eye.z+eye.y)||eye.y>6||
      Math.abs(eye.x-site.x)>110||Math.abs(eye.z-site.z)>129)return;
    const [u,v]=local(eye.x,eye.z);
    if(v< -114||v>33||Math.abs(u)>54||(v< -51&&Math.abs(u)>21))return;
    return v<north-1?'clock':'gallery';
  }
  function ring(eye,reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
    if(!approach(eye)||dispatch.x>=0||local(eye.x,eye.z)[1]>19)return false;
    dispatch.set(0,dispatch.y+1,Number(!!reduced),0);
    return true;
  }
  function update(eye,dt){
    const dd=(eye.x-site.x)**2+(eye.z-site.z)**2+Math.max(0,eye.y-173)**2;
    root.visible=dd<3140**2;near.visible=dd<230**2;
    if(dispatch.x<0)return;
    dispatch.x+=dt;
    if(!near.visible||dispatch.x>=10.75)dispatch.x=-1;
    const t=Math.min(1,Math.max(0,dispatch.x/10.75));
    pair.set(608+(dispatch.z?0:720*t*t*(3-2*t)));
    engine.update(dispatch.x,dispatch.z);
  }
  // Stay clear of the parking row. Look up at the clock without turning
  // the front wheel away from the passage. The rider can go straight on.
  function view(attempt=0){
    const [u,v]=[[-5.42,-57.5],[-4.6,-51],[-6.9,-46]][attempt];
    const [x,z]=place(u,v);
    return {x,z,yaw:site.angle-PI,orbit:-Math.atan2(6.1-u,-25.88-v),
      pitch:-Math.atan2(13,-25.88-v)-.028,opening:155};
  }
  return {plan,shape,root,near,update,ring,view,dispatch,approach};
}

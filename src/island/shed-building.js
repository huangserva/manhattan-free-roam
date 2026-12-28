// The Shed, an interpretation for a ride on West 30th. The shell stands
// deployed on its rails. The light work and public programming are fictional.
// The building's local east-west span follows the game's existing site.
import {Vector4} from 'three';
import {Kit,signAtlas} from './icons-kit.js';
import {cushion,skinMaterial} from './shed-foil.js';
import {datum,rollers,tracks,trucks,radius,rail,station,placed} from './shed-plan.js';

const chalk=0xc6d1d4,steel=0x79939f,pewter=0x48545a,coal=0x202931,
  silver=0xa7b0b1,dark=0x2f393d,bulb=0xffd594,glass=0x334b59;
const sides=[-1,1],pi=Math.PI;
const lip=14.3,top=46.85;

// Hollow trough chord and the narrow white cap over its joint.
function girder(k,a,b,w=.305,z=-.24,d=.45,colour=steel){
  const [x,y]=a,[X,Y]=b,length=Math.hypot(X-x,Y-y);
  const dx=(Y-y)*w/(2*length),dy=(x-X)*w/(2*length);
  const base=[[x+dx,y+dy],[X+dx,Y+dy],[X-dx,Y-dy],[x-dx,y-dy]];
  const rear=base.map(q=>[...q,z-d/2]),front=base.map(q=>[...q,z+d/2]);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    k.panel([front[i],rear[i],rear[j],front[j]],i===0?pewter:colour,0,.18);
  }
  k.panel(front,colour,.022,.25);
  k.panel(rear.reverse(),dark);
}
function frame(k,a,b,w=.226){
  girder(k,a,b,w,-.219,.473,steel);
  girder(k,a,b,w*.32,.042,.048,chalk);
}

function wheel(k,x,z,side){
  const y=rail+radius;
  function disc(r,from,to,paint,metal=.23,n=30){
    k.pipe([x,y,z+side*from],[x,y,z+side*to],r,paint,0,metal,n);
  }
  disc(radius,-.355,.344,pewter);
  disc(.898,.345,.392,silver);
  disc(.821,.392,.421,dark);
  disc(.773,.421,.441,steel);
  disc(.481,.441,.501,pewter);
  disc(.426,.501,.538,chalk);
  disc(.275,.538,.564,coal);
  disc(.183,.564,.604,silver);
  k.close(()=>{
    for(let j=0;j<12;j++){
      const a=j*pi/6,u=x+.66*Math.cos(a),v=y+.66*Math.sin(a);
      k.pipe([u,v,z+side*.441],[u,v,z+side*.475],.039,coal,.01,.38,6);
    }
    for(const s of sides)k.box(x+s*.77,y-.433,z+side*.468,.10,.205,.069,0x414e51,0,.34);
  });
}
function railBed(k,z,side){
  k.box(17.73,rail*.5-.093,z,46.86,rail-.186,1.42,dark,0,.03);
  k.box(17.73,rail-.217,z,46.92,.118,1.51,steel,0,.19);
  k.box(17.73,rail-.079,z,46.89,.158,.485,pewter,0,.36);
  for(let j=0;j<3;j++){
    const x=trucks[j],width=j===2?7.76:3.83;
    for(const d of rollers[j])wheel(k,x+d*.993,z,side);
    k.box(x,7.635,z,width,.345,1.21,steel,.021,.18);
    k.box(x,7.88,z,width-.23,.145,1.20,pewter,0,.2);
    k.box(x,8.135,z,width*.628,.367,1.1,silver,0,.2);
    k.box(x,8.414,z,2.16,.244,1.21,dark,0,.21);
    k.box(x,8.585,z,1.73,.103,1.19,chalk,0,.24);
    k.close(()=>{
      for(const a of [-1,1]){
        const cap=x+a*(width/2-.21);
        k.box(cap,7.263,z+side*.48,.26,.67,.18,steel,0,.14);
        k.box(cap,7.68,z+side*.611,.225,.115,.033,0xe5bc65,.28,.08);
      }
    });
  }
  for(let j=0;j<20;j++){
    const u=-5.7+2.343*(j+.5);
    k.box(u,2.64,z+side*.72,2.311,5.19,.029,j%2?0x455764:0x4b5f6b,.03,.13);
    k.box(u,4.702,z+side*.751,2.336,.069,.056,bulb,.56);
    for(let h=0;h<4;h++)k.box(u,3.8+.127*h,z+side*.754,2.19,.051,.062,coal);
  }
}

// Triangular panels of the lower skin terminate at the three load points.
// The open area between them reveals curtain glazing, not an opaque skirt.
function flanks(k,side){
  const xs=[...trucks],ends=[-5.55,41.02];
  const point=(x,y)=>[side*x,y];
  const bar=(a,b,w)=>frame(k,a,b,w);
  const skin=(a,b,c,d)=>cushion(k,a,b,c,d);
  for(let j=0;j<3;j++){
    const x=xs[j],left=j===0?ends[0]:x-4.15,right=j===2?ends[1]:x+4.15;
    const toe=point(x,8.59),a=point(left,lip),b=point(right,lip);
    skin(toe,a,b,.414);
    bar(toe,a,.58);bar(toe,b,.58);
    if(j===0||j===2){
      const X=point(j===0?left:right,8.59);
      skin(X,toe,j===0?a:b,.17);
      bar(X,toe,.22);
      bar(X,j===0?a:b,.28);
    }
  }
  for(const x of xs)k.pipe([side*x,8.26,-.515],[side*x,9.78,-.36],.425,silver,.01,.27);
}
function foilFace(k,lo,hi,divs,end=false){
  const rise=(top-lip)/2;
  for(let i=0;i<divs;i++){
    const left=lo+(hi-lo)*i/divs,right=lo+(hi-lo)*(i+1)/divs;
    for(let j=0;j<2;j++){
      const base=lip+j*rise;
      const a=[left,base],b=[right,base],c=[right,base+rise],d=[left,base+rise];
      // Zigzag load paths. Both triangular regions meet at one chord.
      if((i+j)%2===0){
        cushion(k,a,b,c);cushion(k,a,c,d);
        frame(k,a,c);
      }else{
        cushion(k,a,b,d);cushion(k,b,c,d);
        frame(k,b,d);
      }
      frame(k,a,d,.148);
      if(i===divs-1)frame(k,b,c,.269);
    }
    if(end){
      const toe=[left,8.61],next=[right,8.61],a=[left,lip],b=[right,lip];
      cushion(k,toe,a,b,.31);cushion(k,toe,b,next,.31);
      frame(k,toe,a);frame(k,toe,b);
      frame(k,toe,next,.51);
    }
  }
  for(const y of [lip,lip+rise,top])frame(k,[lo,y],[hi,y],y===lip?.36:.131);
  k.box((lo+hi)/2,lip-.231,-.12,hi-lo,.14,.44,dark);
  k.box((lo+hi)/2,lip-.306,-.15,hi-lo,.033,.039,bulb,.978);
  k.box((lo+hi)/2,47.01,-.166,hi-lo,.246,.474,steel,.02,.23);
}

function bays(k,w,h,split=5,up=0,glassClass=10){
  k.box(0,up+h/2,-.074,w,h,.146,glass,0,glassClass);
  const num=Math.ceil(w/1.53),dx=w/num;
  for(let a=0;a<=num;a++){
    const x=(a-num/2)*dx;
    k.box(x,up+h/2,.012,.036,h,.066,coal,.021,.16);
    if(a%4===0)k.box(x,up+h/2,.08,.081,h,.133,steel,.01,.13);
  }
  for(let j=0;j<split;j++){
    const y=up+h*(j+.5)/split;
    k.box(0,y,.037,w,.043,.038,dark,.018,.14);
    k.box(0,y+h*.5/split-.091,.031,w,.164,.126,pewter,.015,.23);
    k.close(()=>{
      k.box(0,y+h*.5/split-.168,.105,w,.022,.026,bulb,.31);
    });
  }
  k.box(0,up+.172,.038,w,.34,.134,steel,0,.21);
}
function nameplate(k,w,title,small){
  k.box(0,4.3,.17,w,.979,.369,coal,0,.058);
  k.box(0,3.789,.176,w+.078,.064,.438,silver,0,.13);
  k.box(0,3.748,.259,w-.14,.022,.093,bulb,1.1);
  k.label(0,4.29,.367,w-.514,.798,title,'#faf6e4','#1f282d','bold 79px Helvetica Neue, Arial');
  if(small)k.label(0,3.388,.178,3.07,.478,small,'#f7dda0','#293039','bold 54px Arial');
}
function lobby(k){
  // A stone and blackened metal entrance below the High Line.
  k.at(-41.68,30.63,.0025,()=>{
    const width=39.906;
    k.box(width/2,2.75,-8.498,width,5.5,16.998,pewter);
    k.box(width/2,5.327,.039,width,.273,.103,silver,0,.24);
    k.box(width/2,5.092,.092,width,.042,.079,bulb,.417);
    for(let j=0;j<6;j++){
      const x=width*(j+.5)/6;
      k.at(x,.014,0,()=>{
        bays(k,width/6-.083,4.71,1);
        if(j===0||j===4)nameplate(k,6.33,'THE  SHED','WEST 30TH STREET');
        for(const sign of sides){
          k.box(sign*(width/12-.089),2.2,.044,.126,4.49,.264,dark,.025,.27);
        }
        if(j%2===1){
          for(const s of sides){
            k.box(s*.813,1.722,.154,1.563,3.072,.057,glass,.049,11);
            k.box(s*1.579,1.722,.162,.079,3.075,.168,steel,.053,.22);
            k.box(s*.165,1.217,.263,.054,.61,.074,0xc7bd94,.092,.16);
          }
        }
      });
    }
  });
  k.at(-1.758,22.108,pi/2,()=>{
    k.box(0,2.75,-.155,17,5.497,.33,coal);
    bays(k,16.86,4.76,1);
    nameplate(k,15.5,'EXHIBITIONS     /     PERFORMANCE','');
  });
}

function exhibition(k){
  // The east pane returns at both corners under the moving rail bed.
  const side=39.85;
  k.at(39.25,-8.515,pi/2,()=>{
    bays(k,side,15.36,3);
    nameplate(k,10.4,'THE   SHED','THE  McCOURT');
    k.close(()=>{
      for(let j=-2;j<=2;j++){
        const x=j*2.187;
        k.box(x,1.7,.167,2.12,3.18,.084,glass,.021,11);
        for(const t of sides)k.box(x+t*1.049,1.7,.181,.046,3.19,.112,steel,0,.29);
        k.box(x,1.7,.181,.055,3.19,.108,silver,0,.29);
        for(const t of sides)k.pipe([x+t*.168,.753,.256],[x+t*.168,1.59,.256],.026,chalk,0,.33);
      }
    });
  });
  for(const s of sides){
    k.at(16.775,s===1?11.41:-28.44,s===1?0:pi,()=>bays(k,44.95,15,2));
    const z=tracks[s===1?0:1];
    railBed(k,z,s);
    k.at(0,z+s*.54,s===1?0:pi,()=>{
      flanks(k,s);
      foilFace(k,...(s===1?[-5.55,41.02]:[-41.02,5.55]),6);
    });
    k.at(-23.215,s===1?13.36:-29.81,s===1?0:pi,()=>{
      bays(k,35.03,39.95,8,0,11);
      for(const e of sides){
        k.box(e*17.365,19.85,.072,.401,39.75,.43,steel,.04,.19);
        k.box(e*17.138,19.85,.187,.157,39.72,.254,chalk,0,.22);
      }
      k.box(0,39.33,.103,35.13,1.15,.487,pewter,.026,.22);
      k.box(0,38.66,.31,34.88,.053,.035,bulb,.59);
    });
  }
  k.at(41.02,-8.515,pi/2,()=>foilFace(k,-21.585,21.585,6,true));
  // Sill under the east end, with both bypasses left open at street level.
  k.box(40.19,8.667,-8.515,1.37,.58,42.72,pewter,.015,.3);
  // West return and two continuous decks. The dark reveals give the
  // overhead pillows a backing when the camera is below the street lip.
  k.box(-40.566,19.96,-8.225,.32,39.93,43.17,pewter,0,.081);
  k.box(-23.215,39.77,-8.225,35.04,.36,43.17,steel);
  k.box(16.73,30.069,-8.515,46.39,32.31,42.95,pewter);
  k.box(17.74,47.32,-8.515,46.54,.488,43.21,steel,.027,.22);
  for(let j=0;j<14;j++){
    const x=-4.18+3.37*j;
    k.box(x,47.72,-8.515,1.98,.46,42.93,j%3===0?chalk:0xaab4be,0,.23);
  }
  k.box(-5.51,43.53,-8.515,.36,7.44,43.17,dark,.02,.22);
  for(let j=-2;j<=2;j++)k.box(-23.33+5.22*j,40.29,-8.225,3.76,.686,30.6,dark,0,.26);
  lobby(k);
}

export function buildShed(plan){
  const score=new Vector4(-1,0,0,0);
  const k=new Kit({id:'shed',x:0,z:0,angle:0,n:'West 30th Street'},null,skinMaterial(score),signAtlas());
  k.at(datum.x,datum.z,-datum.angle,()=>exhibition(k));
  const {root,near}=k.build(),shell=root.getObjectByName('Structure');
  const shape=shell.geometry;
  shape.computeBoundingBox();
  shell.name='shed';shell.userData.portraitBounds=shape.boundingBox.clone();
  function strike(eye,reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
    if(!eye||eye.y>10)return false;
    const [x,z]=station(eye.x,eye.z);
    if(!Number.isFinite(x+z)||x< -75||x>88||z< -63||z>57||score.x>=0)return false;
    score.set(0,score.y+1.59,1,Number(!!reduced));
    return true;
  }
  function update(eye,dt){
    const d=(eye.x-datum.x)**2+(eye.z-datum.z)**2+Math.max(0,eye.y-50)**2;
    root.visible=d<2400**2;
    near.visible=d<185**2;
    if(score.x>=0){
      score.x+=dt;
      if(score.x>11||!near.visible)score.x=-1;
    }
  }
  function view(){
    // Start alongside the glass, facing up the street, with the rider
    // looking to their left. Normal pedalling turns the view forward.
    const [x,z]=placed(49.68,-4.23);
    return {x,z,yaw:datum.angle,orbit:-1.22,pitch:-.586,opening:108};
  }
  return {root,shape,plan,update,strike,score,view};
}

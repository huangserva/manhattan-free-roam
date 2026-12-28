// Vertical window strips are recessed behind fins; the repeating part of
// the office grid lives in the material so the skyline is one draw call.
import {PI,ivory,bronze,rim,gold} from './icons-kit.js';
import {south} from './park-arch-plan.js';

const side=[-1,1],clay=0xbaa58a,pale=0xd7c9ae,clad=0x537e75,shadow=0x67584c;
const X=6.12,Z=-3.895;

function courses(k,x,z,w,d,y,extra=false){
  for(const [b,e,h,c] of [[-.5,.26,.26,shadow],[-.32,.74,.23,ivory],[.01,1.1,.46,rim],[.43,.69,.41,pale],[.69,.85,.13,bronze]]){
    k.box(x,y+b,z,w+e,h,d+e,c,extra?.13:.05,extra?8:0);
  }
}

function shaft(k,x,z,w,d,y,H,count,rows,high=false){
  const h=H-y;
  k.box(x,y+h*.5,z,w,h,d,clay,.03,8);
  for(const turn of side){
    function run(W,N,origin,face){
      const pitch=(W-1.46)/N,gw=pitch*(high?.728:.654);
      for(let i=0;i<N;i++){
        const a=(i-(N-1)*.5)*pitch,v=origin+face*a,top=H-.65;
        k.panel([[a-gw*.5,y+.42,.031],[a+gw*.5,y+.42,.031],[a+gw*.5,top,.031],[a-gw*.5,top,.031]],shadow,v,9+gw/100);
        const ledge=a+pitch*.5;
        k.box(ledge,y+h*.5,.123,pitch-gw-.078,h-.22,.358,high?pale:0xbaa686,.05,8);
        if(!i)k.box(a-pitch*.5,y+h*.5,.123,pitch-gw-.078,h-.22,.358,pale,.03,8);
        if(high||!(i%3)){
          k.box(ledge,y+h*.5,.324,.131,h-.56,.149,ivory,.12,8);
          k.box(ledge,H-1.01,.376,pitch-gw+.08,.95,.31,ivory,.14);
          k.box(ledge,y+.854,.297,pitch-gw+.137,1.22,.295,pale,.068);
        }
      }
      k.box(0,H-.698,.18,W,.285,.6,ivory,.07);
      k.close(()=>{
        for(let j=1;j<rows;j++){
          const offset=18.15+j*3.747;
          if(offset>y+.2&&offset<H-.74)
            k.box(0,offset-.415,.064,W-.44,.071,.104,pale,.031);
        }
        for(let i=0;i<N;i++){
          const a=(i-(N-1)*.5)*pitch;
          k.box(a,y+h*.5,.061,.054,h-.85,.097,bronze,.013,.11);
        }
      });
    }
    k.at(x,z+turn*d*.5,turn===1?0:PI,()=>run(w,count,x,turn));
    k.at(x+turn*w*.5,z,turn*PI/2,()=>run(d,Math.round(count*d/w),z,-turn));
  }
  courses(k,x,z,w,d,H,high);
}

function mansard(k,w,d,y,top,W,D){
  for(const s of side){
    k.panel([[X-s*w*.5,y,Z+s*d*.5],[X+s*w*.5,y,Z+s*d*.5],[X+s*W*.5,top,Z+s*D*.5],[X-s*W*.5,top,Z+s*D*.5]],clad,0,12);
    k.panel([[X+s*w*.5,y,Z+s*d*.5],[X+s*w*.5,y,Z-s*d*.5],[X+s*W*.5,top,Z-s*D*.5],[X+s*W*.5,top,Z+s*D*.5]],clad,0,12);
    for(let j=-6;j<=6;j++){
      k.pipe([X+j*w/12,y,Z+s*d*.5],[X+j*W/12,top,Z+s*D*.5],.072,0x8cae92,.09,.24,5);
      k.pipe([X+s*w*.5,y,Z+j*d/12],[X+s*W*.5,top,Z+j*D/12],.074,0x8cae92,.09,.23,5);
    }
  }
}

function crown(k){
  // Bronze colonnade and a patinated, stepped lantern.
  k.box(X,121.14,Z,36.16,15.21,42.18,0x624137,.25,8);
  k.at(X,Z,0,()=>k.four(i=>{
    const d=i%2?18.081:21.09,w=i%2?42.18:36.16,count=i%2?13:11;
    const gap=(w-.52)/count;
    for(let j=0;j<count;j++){
      const x=(j-(count-1)*.5)*gap;
      k.box(x,121.12,d+.05,gap*.69,12.39,.14,0x2e3841,.114,.18);
      k.box(x,120.75,d+.14,.132,12.39,.165,gold,.56,.31);
      k.round(x+gap*.5,114.1,d+.15,.437,13.19,pale,.43,8,9,.82);
      k.box(x+gap*.5,127.48,d+.18,1,.77,1,ivory,.57);
      for(let r=0;r<3;r++)k.box(x,116.21+3.54*r,d+.164,gap*.708,.16,.23,bronze,.03,.18);
    }
  }));
  courses(k,X,Z,37.54,43.97,128.67,true);
  k.box(X,130.45,Z,36,3.62,42.24,ivory,.23,8);
  courses(k,X,Z,36,42.24,132.25,true);
  mansard(k,35.42,41.65,132.82,140,22.75,29.84);
  k.box(X,140,Z,22.75,1.13,29.84,clad,0,12);
  for(const sign of side){
    for(const s of side){
      const a=X+sign*15,b=Z+s*18.12;
      k.round(a,131.9,b,1.18,5.39,clay,.19,8,8,.84);
      k.round(a,136.75,b,1.34,1.16,pale,.21,.04,8,.83);
      k.round(a,137.91,b,1.03,1.83,clad,0,12,10,.12);
      k.sphere(a,139.79,b,.38,.51,.38,gold,.41,.3);
    }
    for(let i=-2;i<=2;i++){
      const a=X+i*5.36,b=Z+sign*18.32;
      k.box(a,135.14,b,2.19,3.89,3.22,clad,.01,12);
      k.box(a,135.16,b+sign*1.641,1.32,2.398,.104,gold,.88);
      k.pipe([a,137.03,b-1.61],[a,137.03,b+1.61],1.093,clad,.05,12,12);
    }
  }
  k.box(X,142.48,Z,16.8,4.97,19.54,clad,0,12);
  courses(k,X,Z,16.9,19.59,144.68,true);
  k.round(X,144.79,Z,7,5.18,clad,0,12,12,.73);
  k.round(X,149.54,Z,5.53,.66,gold,.35,.55,24,.92);
  k.round(X,150.2,Z,3.5,5.28,0x355355,.136,.26,16);
  for(let i=0;i<12;i++){
    const a=i*PI/6;
    k.round(X+3.72*Math.cos(a),150.16,Z+3.72*Math.sin(a),.24,5.52,rim,.54,.21);
  }
  for(const [y,r,h,R] of [[155.43,4.37,.52,4.7],[155.95,4.16,2.74,2.92],[158.69,2.92,1.44,1.12],[160.13,1.12,1.88,1.42],[162.01,1.62,3.78,.38],[165.79,.38,6.41,.065]])
    k.round(X,y,Z,r,h,clad,.06,12,18,R/r);
  k.sphere(X,166.34,Z,.617,.64,.617,gold,.61,.42);
}

export function upperCity(k){
  const podium=16.39;
  shaft(k,-34.455,0,35.09,2*south,podium,64.18,12,14);
  shaft(k,41.3,0,21.4,2*south,podium,64.18,7,14);
  shaft(k,6.845,24.04,47.51,11.96,podium,64.18,15,14);
  shaft(k,-14.78,-3.895,4.26,43.97,podium,64.18,1,14);
  shaft(k,27.745,-3.895,5.69,43.97,podium,64.18,2,14);
  shaft(k,X,Z,37.54,43.97,podium,113.61,12,26,true);
  crown(k);
}

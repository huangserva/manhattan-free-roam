import { PI,TAU,stone,ivory,rim,grey,iron,glass,onyx,bronze,gold,warm,brick,copper,bay,column,cap } from './icons-kit.js';

// Ramp edge traced as a single continuous spiral. The narrow ribbon below
// each concrete band is tinted clerestory glass, not a stack of cylinders.
export function spiral(k){
  const shell=0xf8f2e5, rise=3.2, N=64;
  k.block(10.63,0,14.85,17.36,16.85,30.19,shell,.03);
  k.block(.11,0,-13.36,28.33,16.71,33.44,ivory,.05);
  k.block(8.73,16.71,-15.34,10.93,15.29,29.28,stone,.035);
  k.at(3.26,-15.74,-PI/2,()=>{
    for(const y of [19,23,27,30]){
      k.box(0,y,.02,27,1.17,.22,glass,.14,.44);
      for(let i=-7;i<=7;i++)k.box(1.76*i,y,.15,.085,1.23,.21,grey,.17);
    }
  });
  k.round(-3,0,-16.84,12.44,13,glass,.17,.48,36);
  for(const y of [3,7.3,11.6])k.round(-3,y,-16.84,12.62,3.33,shell,.028,0,36);
  k.solid(-3,0,-16.84,12.62,15);
  k.at(-2.11,12.16,0,()=>{
    const radius=t=>13.08+Math.min(6,t)*.607;
    const point=(t,dy=0,offset=0)=>[
      (radius(t)+offset)*Math.cos(t*TAU),
      3.2+rise*t+dy,(radius(t)+offset)*Math.sin(t*TAU)];
    k.round(0,0,0,radius(0)-.52,3.6,glass,.17,.52,40);
    k.solid(0,0,0,radius(0)-.52,3.6);
    k.round(0,3.44,0,radius(0)-.36,21.54,0x476573,.2,.51,64,1.29);
    for(let i=0;i<7;i++)k.solid(0,3.18+i*rise,0,radius(i+1),rise);
    for(let i=0;i<6*N;i++){
      const a=i/N,b=(i+1)/N;
      k.panel([point(a),point(b),point(b,2.83,.51),point(a,2.83,.51)],shell,.055);
      k.panel([point(a,2.83,.51),point(b,2.83,.51),point(b,rise,-.09),point(a,rise,-.09)],glass,.19,.39);
      k.panel([point(a),point(b),point(b,0,-.61),point(a,0,-.61)],stone,.045);
      if(i%4===0)k.close(()=>k.pipe(point(a,2.83,.51),point(a,rise,-.09),.062,ivory,.04,.24,4));
    }
    k.round(0,22.41,0,17.31,3.24,shell,.071,0,64);
    k.solid(0,22.41,0,17.31,3.24);
    k.round(0,25.64,0,16.78,.27,stone,.14,0,48);
    k.round(0,25.86,0,9.31,1.61,0x8ab5c6,.43,.52,36,.11);
    k.solid(0,25.65,0,9.31,1.01);
    k.solid(0,26.66,0,5.08,.82);
    for(let i=0;i<12;i++)k.at(0,0,i*TAU/12,()=>{
      k.pipe([0,25.93,9.3],[0,27.53,.93],.149,rim,.12,.23,6);
    });
    k.round(0,27.42,0,1.12,.32,grey,.1,.3,16);
    k.solid(0,27.47,0,1.12,.27);
  });
  k.at(-15.21,.8,-PI/2,()=>{
    k.block(0,0,.38,26,4.4,3.96,glass,.18,.41);
    k.block(0,3.63,.74,28,1.74,4.51,shell,.1);
    k.label(0,4.5,3.01,19.49,1.52,'SOLOMON R. GUGGENHEIM MUSEUM','#403f40','#ded8ce','500 61px Arial');
    k.close(()=>{
      k.box(0,1.61,2.42,6.8,3.22,.2,warm,.48,.14);
      for(let j=-7;j<8;j++)k.box(j*1.68,1.83,2.45,.121,3.66,.24,0x727675,.085,.32);
      for(const s of [-1,1])k.box(s*1.3,1.27,2.59,.13,.76,.12,bronze,.02,.32);
      k.box(0,3.61,2.61,24.2,.082,.21,warm,.86);
    });
  });
}

// A shallow ribbed dome. A profile, shared between the glass and its
// collision rings, lets the player climb down the separate roof tiers.
function dome(k,y,r,h){
  const levels=10,n=32;
  const edge=i=>r*Math.sqrt(1-(i/levels)**2);
  const color=0x6b777d;
  for(let i=0;i<levels;i++){
    const a=y+h*i/levels;
    k.round(0,a,0,edge(i),h/levels,color,.06,.28,n,Math.max(.01,edge(i+1)/edge(i)));
    k.solid(0,a,0,edge(i),h/levels);
  }
  for(let j=0;j<16;j++)k.at(0,0,j*TAU/16,()=>{
    for(let i=0;i<levels;i++)
      k.pipe([0,y+h*i/levels,edge(i)],[0,y+h*(i+1)/levels,edge(i+1)],.109,copper,.12,.29,5);
  });
}

export function low(k){
  k.block(0,0,0,59.05,15.61,33.69,stone,.06,4);
  k.block(0,0,-4.21,34.13,18.54,51.72,0xb7ac96,.055,4);
  for(const s of [-1,1])k.at(s*29.51,0,s*PI/2,()=>{
    for(let j=-3;j<=3;j++){
      const x=j*4.52;
      bay(k,x,7.28,.02,2.74,8.75,j+2*s);
      k.box(x+1.96,7.58,0,.67,13.44,.84,ivory,.05,4);
    }
    for(const [y,h] of [[.53,1.06],[2.01,.23],[12.51,.32],[14.04,1.19],[15.38,.55]])
      k.box(0,y,0,34.14,h,1.25,ivory,.065,4);
  });
  for(const s of [-1,1])k.at(0,s>0?16.84:-16.84,s>0?0:PI,()=>{
    for(const d of [-1,1]){
      for(let i=0;i<3;i++)bay(k,d*(19.47+3.92*i),7,.04,2.17,9.2,i+s);
      for(const y of [1,12.8,14.05,15.47])k.box(d*23.27,y,.03,12.59,y===1?1.96:.56,.86,ivory,.03,4);
    }
  });
  k.at(0,-30.06,PI,()=>{
    for(let j=-3;j<=3;j++)bay(k,j*4.52,7.86,.01,2.68,8.79,j);
    for(const [y,h] of [[.65,1.3],[2.72,.3],[13,.44],[15.45,1.83],[18,.67]])
      k.box(0,y,.02,34.64,h,1.27,ivory,.04,4);
  });
  for(let j=0;j<7;j++)k.block(0,j*.21,25.62-.335*j,34.2,.21,9.58-.67*j,j%2?ivory:stone,.034,4);
  for(let j=0;j<10;j++){
    const x=(j-4.5)*3.29;
    column(k,x,24.18,1.47,13.27,.948,ivory,16);
    k.solid(x,1.47,24.18,1,13.27);
    k.close(()=>{
      for(const p of [-1,1]){
        k.sphere(x+p*.94,13.78,24.95,.38,.42,.26,stone,.065,.12,7);
        k.sphere(x+p*.94,13.78,25.12,.22,.23,.16,bronze,.08,.18,6);
      }
    });
  }
  for(let j=-4;j<=4;j++){
    const x=j*3.28;
    bay(k,x,9.69,21.68,2.47,5.22,2*j);
    if(Math.abs(j)<2)bay(k,x,3.85,21.68,2.4,4.71,1);
  }
  k.block(0,14.73,24.06,34.42,4.72,7.05,stone,.08,4);
  k.label(0,16.76,27.61,29,1.46,'COLUMBIA UNIVERSITY','#49392d','#d7c8b2','bold 58px Georgia');
  for(const y of [14.9,15.55,17.97,18.61,19.39]){
    k.box(0,y,24.11,35.11,.42,7.71,ivory,.056);
  }
  k.block(0,15.63,0,38.67,3.95,38.67,stone,.04,4);
  k.round(0,19.58,0,17.49,6.01,ivory,.076,4,32);
  k.solid(0,19.58,0,17.49,6.01);
  for(let u=0;u<24;u++)k.at(0,0,u*TAU/24,()=>{
    bay(k,0,22.56,17.45,2.57,3.8,u);
  });
  for(const y of [19.67,20.27,24.88,25.47])k.round(0,y,0,17.91,.52,stone,.08,0,32);
  dome(k,25.8,17.3,8.82);
  k.round(0,34.42,0,2.51,.58,bronze,.18,.21,12,.87);
  k.solid(0,34.42,0,2.51,.58);
}

export function grant(k){
  k.box(0,.007,13.78,24.9,.027,4.75,0xbead94,.01,7);
  for(let j=0;j<6;j++)k.block(0,.227*j,14.44-.218*j,16.3,.227,2.68-.436*j,j%2?ivory:stone,.04,4);
  k.block(0,0,0,26.44,1.36,26.43,grey,.035,4);
  k.block(0,1.36,-1.97,25.44,17.13,21.51,stone,.062,4);
  for(const s of [-1,1])k.at(12.71*s,-1.97,PI/2*s,()=>{
    for(const u of [-1,1])k.box(u*8.9,9.59,0,2.47,16.46,.72,ivory,.04,4);
    k.box(0,9.39,.11,9.7,9.7,.4,grey,.05,4);
    k.box(0,9.39,.19,9.16,9.16,.45,stone,.062,4);
    k.close(()=>{
      for(let i=-6;i<=6;i++)k.box(i*1.173,16.74,.02,.35,.39,.4,ivory,.06);
      for(let i=0;i<30;i++){
        const a=i*TAU/30,b=(i+1)*TAU/30;
        k.pipe([3.22*Math.sin(a),9.4+3.22*Math.cos(a),.5],
          [3.22*Math.sin(b),9.4+3.22*Math.cos(b),.5],.27,i%2?ivory:stone,.055,0,5);
      }
    });
  });
  for(let j=0;j<6;j++){
    const x=(j-2.5)*3.99;
    column(k,x,11.06,1.36,13.62,1.02,ivory,14);
    k.solid(x,1.36,11.06,1.06,13.62);
  }
  k.box(0,6.25,8.875,5.44,9.77,.66,grey,.02,4);
  k.box(0,5.67,9.27,4.27,8.64,.31,bronze,.08,.3);
  k.box(0,5.67,9.43,.19,8.64,.16,onyx);
  k.block(0,14.96,9.85,25.74,3.41,6.66,stone,.072,4);
  k.label(0,16.58,13.21,15.37,1.49,'LET US HAVE PEACE','#413121','#cabba0','600 65px Georgia');
  for(const [y,w,h] of [[18.38,26.88,.79],[19.17,27.24,.45],[19.62,24.74,1.77],[21.39,25.87,.74]])
    k.block(0,y,0,w,h,w,ivory,.058,4);
  k.round(0,22.11,0,7.8,12.45,0xb9aa93,.035,4,32);
  k.solid(0,22.11,0,7.8,12.45);
  for(let j=0;j<24;j++)k.at(0,0,j*TAU/24,()=>{
    column(k,0,10.3,22.11,10.61,.64,ivory,10);
    k.solid(0,22.11,10.3,.71,10.61);
    if(j%2)bay(k,0,27.22,7.77,1.92,5.62,j);
  });
  for(const [y,r,h] of [[32.71,11.81,1.55],[34.26,12.04,.78],[35.04,11.49,.92]]){
    k.round(0,y,0,r,h,ivory,.08,4,32);
    k.solid(0,y,0,r,h);
  }
  for(let i=0;i<13;i++){
    const r=11.09-.809*i,y=35.96+i*.841;
    k.round(0,y,0,r,.844,stone,.067,4,32);
    k.solid(0,y,0,r,.844);
  }
}


// The auditorium stretches back to 126th Street, while only the narrow
// lobby fronts 125th. The marquee hangs overhead, clear of the pavement.
export function apollo(k){
  const red=0xb21b23, trim=0xc29a63;
  k.block(.05,0,-17.11,34.1,19.16,25.42,brick,.048,3);
  k.block(.05,19.16,-17.11,33.17,.73,24.93,grey,.03);
  k.at(0,-29.82,PI,()=>{
    for(let i=-3;i<=3;i++)bay(k,i*4.39,11.39,.03,2.06,4.66,i);
    k.box(0,4.57,.03,34.11,.58,.86,ivory,.09);
    k.box(0,18.84,.01,34.36,.63,.99,stone,.079);
    for(const x of [-12,0,12])k.box(x,1.96,.074,3.93,3.92,.34,iron,.16,.28);
  });
  k.at(-9.66,29.55,0,()=>{
    k.block(0,0,-16.98,14.94,18.31,34.04,0x954233,.039,3);
    for(const [y,w,h] of [[.33,14.96,.66],[4.13,15.21,.68],[7.4,15.52,.72],[16.07,15.22,.69],[17.22,15.64,.49],[18.23,15.82,.39]]){
      k.box(0,y,.032,w,h,1.21,ivory,.047,4);
    }
    for(const x of [-6.83,-2.34,2.34,6.83]){
      k.box(x,11.78,.16,.72,8.28,.71,stone,.04,4);
      k.box(x,15.61,.29,1.13,.39,.84,rim,.07);
      k.box(x,1.95,.14,.91,3.9,.71,onyx,.07,.32);
      k.box(x,2.18,.55,.25,2.82,.24,gold,.58,.22);
    }
    for(const x of [-4.46,0,4.46]){
      bay(k,x,11.7,.11,2.98,6.69,x);
      k.box(x,11.91,.28,3.38,.55,.31,ivory,.045,4);
      k.box(x,1.92,.21,3.89,3.81,.31,bronze,.06,.26);
      k.box(x,1.89,.38,3.41,3.24,.25,glass,.32,.39);
      k.box(x,3.11,.54,3.48,.63,.15,warm,.71,.27);
      k.box(x,1.81,.52,.13,3.56,.09,trim,.18,.28);
      for(const p of [-1,1])k.box(x+p*.27,1.31,.64,.073,.81,.12,gold,.25,.36);
    }
    k.solid(0,0,.21,14.96,4,.91);
    k.block(0,4.1,2.46,15.1,2.71,4.89,red,.24,.24);
    for(const y of [4.11,4.39,6.51,6.76])k.box(0,y,2.48,15.37,.14,5.08,trim,.56,.28);
    k.label(0,5.81,4.929,14.49,.72,'W I N T E R    I N    H A R L E M','#261714','#fff3d5','bold 80px Arial');
    k.label(0,5.07,4.929,14.49,.72,'T O N I G H T    /    J A Z Z     8 P M','#461817','#fff3d5','bold 80px Arial');
    for(const s of [-1,1])k.at(7.59*s,2.49,PI/2*s,()=>{
      k.label(0,5.44,.037,4.31,1.66,'APOLLO','#fff4dd','#c31423','900 85px Arial');
    });
    // Blade at right angles to the building. Each face reads downwards.
    k.block(0,6.79,2.07,1.14,15.19,3.89,red,.21,.23);
    for(const s of [-1,1])k.at(.58*s,2.05,PI/2*s,()=>{
      for(const x of [-1.81,1.81])k.box(x,14.33,.024,.09,14.82,.12,0xff8d4b,.84,.16);
      for(let i=0;i<6;i++){
        const y=20.24-i*2.35;
        k.label(0,y,.05,2.73,2.39,'APOLLO'[i],'#fff5df','#be1424','900 100px Arial');
      }
    });
    k.close(()=>{
      for(const s of [-1,1]){
        k.box(s*.48,14.37,4.04,.08,15.08,.13,gold,.78);
        for(let i=0;i<35;i++)k.sphere(s*.45,7.04+i*.43,4.12,.071,.102,.075,warm,1.11,.03,4);
      }
      for(let j=-20;j<=20;j++)for(const y of [4.25,6.63])
        k.sphere(j*.369,y,5.036,.093,.093,.081,0xffecb6,1.13,.05,4);
      for(let i=0;i<11;i++)k.box((i-5)*1.37,4.072,2.58,.15,.066,4.3,warm,.78,.13);
      for(let i=-15;i<=15;i++)k.box(i*.46,16.63,.17,.24,.36,.6,rim,.07);
    });
  });
}

export function beacon(k){
  const c=0xcf3027;
  k.round(0,0,0,3.17,.45,grey,.04,.06,24);
  k.solid(0,0,0,3.17,.45);
  k.round(0,.45,0,2.8,7.22,c,.11,.145,32,.64);
  for(let i=0;i<7;i++)k.solid(0,.45+i*7.22/7,0,2.8-1.008*i/7,7.22/7);
  for(const y of [.6,2.84,5.56,7.43])k.round(0,y,0,2.88-1.008*(y-.45)/7.22,.113,0x912419,.09,.19,32);
  k.round(0,7.65,0,1.83,.49,rim,.11,.28,24,1.27);
  k.round(0,8.12,0,2.45,.23,iron,.04,.42,24);
  k.solid(0,7.65,0,2.45,.7);
  k.round(0,8.35,0,1.44,.69,ivory,.052,.13,16);
  k.round(0,9.04,0,1.39,1.48,0xffcf8d,.37,6,16);
  k.solid(0,8.35,0,1.44,2.17);
  k.round(0,10.52,0,1.64,.2,iron,.11,.29,16);
  k.round(0,10.72,0,1.62,.87,iron,.063,.31,16,.08);
  k.solid(0,10.52,0,1.64,.49);
  k.solid(0,11.01,0,1.13,.41);
  k.round(0,11.5,0,.11,.5,gold,.25,.4,8);
  k.solid(0,11.42,0,.42,.58);
  k.at(0,2.63,0,()=>{
    k.box(0,1.52,.03,1.32,2.14,.34,ivory,.078);
    k.box(0,1.47,.19,1.08,2.04,.14,iron,.08,.21);
    k.box(0,2.05,.265,.65,.61,.14,warm,.41,.1);
    k.box(0,2.69,.04,1.41,.17,.65,grey,.11,.18);
    k.solid(0,.45,.11,1.41,2.33,.58);
  });
  k.four(()=>bay(k,0,4.75,2.18,.67,1.07,3));
  for(let i=0;i<16;i++)k.at(0,0,i*TAU/16,()=>{
    k.round(0,9,1.38,.06,1.56,onyx,.06,.25,6);
    k.close(()=>{
      k.round(0,8.27,2.27,.046,1.11,iron,.055,.28,6);
      for(const y of [8.8,9.34])k.pipe([0,y,2.27],[.87,y,2.098],.045,iron,.048,.28,6);
      for(const y of [1.16,2.69,3.59,5.37,6.26])k.sphere(0,y,2.82-1.008*(y-.45)/7.22,.044,.043,.045,0x97291c,.062,.18,4);
    });
  });
}

// The four open courts follow the OSM inner rings. The southwest garden
// and the central cloister are linked by a foot passage under the gallery.
export function cloisters(k){
  const wall=0xb2916e,cream=0xe3d1ae,rust=0x9c4629;
  function gallery(x,z,w,d,h,r){
    k.block(x,0,z,w,h,d,wall,.066,4);
    const long=w>d;
    k.at(x,z,long?0:PI/2,()=>{
      const a=Math.max(w,d)/2+.28,b=Math.min(w,d)/2+.24;
      k.box(0,h-.2,0,a*2,.42,b*2,cream,.062,4);
      for(const s of [-1,1]){
        k.panel([[-a,h,b*s],[a,h,b*s],[a,h+r,0],[-a,h+r,0]],rust,.071,.08);
        k.panel([[a*s,h,-b],[a*s,h,b],[a*s,h+r,0]],wall,.071,4);
        k.pipe([-a,h,b*s],[a,h,b*s],.107,bronze,.06,.17,5);
      }
      k.pipe([-a,h+r,0],[a,h+r,0],.179,rust,.06,.1,7);
      for(let i=0;i<5;i++)k.solid(0,h+i*r/5,0,2*a,r/5,2*b*(1-i/5));
    });
  }
  // Southern double garden.
  gallery(-13.55,18.78,6.98,10.04,9.05,3.92);
  gallery(6.36,18.78,25.94,10.04,9.05,3.92);
  k.block(-8.31,3.66,18.78,3.52,5.39,10.04,wall,.061,4);
  for(const side of [-1,1])k.at(-8.31,18.78,side===1?0:PI,()=>{
    k.panel([[-1.82,9.05,5.24],[1.82,9.05,5.24],[1.82,12.97,0],[-1.82,12.97,0]],rust,.06,.09);
    k.box(0,3.67,5.05,4.12,.27,.48,cream,.074);
    k.box(0,8.85,5.05,4.16,.42,.48,cream,.073);
    for(const s of [-1,1])k.box(s*1.79,1.88,5.11,.26,3.76,.47,cream,.07,4);
  });
  gallery(-20,30.54,4.04,21.65,7.17,2.24);
  gallery(-14.09,39.73,7.94,3.25,6.56,1.42);
  gallery(-5.37,39.73,2.57,3.25,6.56,1.42);
  k.block(-8.33,3.52,39.73,3.59,3.04,3.25,wall,.064,4);
  for(const s of [-1,1]){
    k.panel([[-10.34,6.56,39.73+s*1.86],[-6.39,6.56,39.73+s*1.86],
             [-6.39,7.98,39.73],[-10.34,7.98,39.73]],rust,.074,.08);
    for(const z of [41.43,38.11]){
      column(k,-8.33+s*1.77,z,.03,3.56,.185,cream,9);
      k.solid(-8.33+s*1.77,0,z,.23,3.56);
    }
  }
  k.solid(-8.33,6.54,39.73,3.55,.71,3.65);
  k.solid(-8.33,7.25,39.73,3.55,.72,1.82);
  k.label(-8.33,4.94,41.394,4.93,.76,'THE  CLOISTERS','#ead8ae','#4b402d');
  k.box(-8.33,.009,22.61,2.71,.031,40.24,0xc5b392,.026,7);
  k.box(-7.42,.006,-1.54,14.71,.026,16.68,0xc6b698,.011,7);
  k.box(-10.81,.006,30.92,14.87,.026,15,0xa68c73,.011,7);
  for(const z of [-8.26,5.15])k.box(-7.12,.023,z,12.48,.016,.31,bronze,.05,.17);
  for(const x of [-13.23,-1.02])k.box(x,.023,-1.55,.31,.016,13.18,bronze,.05,.16);
  gallery(.29,32.32,8.91,17.68,8.39,3.49);
  gallery(16.45,32.15,5.9,18.3,9.82,3.38);
  gallery(9.19,38.42,8.76,5.85,7.47,1.93);
  // Central court and the two ends of the wing along the Hudson.
  gallery(-21.39,.94,13.95,36.56,9.94,4.05);
  gallery(8.07,-3.18,16.59,34.82,11.1,4.28);
  gallery(-17.31,-20.25,24.52,7.42,7.25,2.95);
  gallery(-6.17,-16.89,12.6,14.29,9.12,4.6);
  gallery(-22.45,21.33,12.29,8.63,9.11,4.32);
  // Two open doorways along x=-9 lead through to the central court.
  k.block(-13.09,0,10.21,6.14,7.21,7.02,wall,.053,4);
  k.block(-3.44,0,10.21,6.42,7.21,7.02,wall,.053,4);
  k.block(-8.34,3.66,10.21,3.41,3.55,7.02,wall,.075,4);
  for(let i=0;i<5;i++)k.solid(-8.31,9.05+i*.784,18.78,3.52,.784,10.48*(1-i/5));
  // North transept and four sides of the smallest court.
  gallery(24.83,-21.87,17.48,7.74,9.8,4.02);
  gallery(8.94,-25.17,13.74,22.68,11.88,5.72);
  gallery(-19.37,-32.14,2.49,17.97,6.24,1.33);
  gallery(-9.84,-32.52,2.26,17.59,6.15,1.43);
  gallery(-14.51,-39.05,7.41,3.68,6.28,1.68);
  gallery(-14.51,-25.78,7.41,4.51,6.4,1.8);
  // Fuentidueña Chapel. The circular north apse is an independent
  // footprint on the same axis as the main nave.
  gallery(-3.56,-33.75,10.49,17.54,11.71,3.66);
  k.round(-3.58,0,-45.67,4.49,8.98,wall,.069,4,20);
  k.solid(-3.58,0,-45.67,4.49,8.98);
  k.round(-3.58,8.94,-45.67,4.77,2.63,rust,.075,.08,20,.06);
  for(let j=0;j<4;j++)k.solid(-3.58,8.98+j*.66,-45.67,4.7*(1-.23*j),.66);
  k.block(-3.58,0,-44.07,8.63,8.92,3.52,wall,.047,4);
  for(let j=-2;j<=2;j++)k.at(-3.58,-45.67,PI+j*.63,()=>{
    bay(k,0,5.71,4.43,1.01,3.36,j+2);
    k.pipe([0,7.36,4.33],[0,7.36,4.53],.52,bronze,.07,.14,10);
    k.box(1.29,4.35,4.25,.33,8.68,.69,cream,.054,4);
  });
  // Tall campanile with paired apertures and a terracotta pyramid.
  k.at(4.83,-6.43,0,()=>{
    k.block(0,0,0,9.12,27.89,9.12,wall,.092,4);
    for(const y of [16.86,20.61,26.44,27.37])k.box(0,y,0,9.42,.39,9.42,cream,.03,4);
    k.four(()=>{
      for(const x of [-2.98,0,2.98]){
        k.box(x,23.08,4.57,1.62,3.81,.17,onyx,.06);
        k.pipe([x,24.98,4.51],[x,24.98,4.65],.81,onyx,.06,0,12);
        k.box(x,21.16,4.65,1.91,.22,.47,cream,.07);
        k.close(()=>column(k,x,4.68,21.18,3.82,.145,cream,8));
      }
      for(let i=-5;i<=5;i++)k.box(i*.76,26.93,4.56,.31,.32,.37,cream,.083,4);
    });
    cap(k,0,27.89,0,9.88,9.88,5.51,rust);
  });
  for(const [x,z,yaw,n,spacing] of [[-28.36,1,-PI/2,8,4.35],[-14.4,-1,PI/2,4,3.68],[16.38,-4,PI/2,6,3.17],[19.4,32,PI/2,4,3.62],[7.1,23.82,0,6,3.47],[24.8,-25.75,PI,4,4.06],[24.87,-18.01,0,4,4.06]]){
    k.at(x,z,yaw,()=>{
      for(let i=0;i<n;i++){
        const u=(i-(n-1)/2)*spacing;
        bay(k,u,4.26,.03,1.26,3.72,i);
        k.pipe([u,6.07,-.02],[u,6.07,.109],.63,i%3?bronze:warm,i%3?.02:.42,.17,12);
        k.box(u+1.42,3.67,.24,.47,7.34,.83,cream,.052,4);
      }
    });
  }
}

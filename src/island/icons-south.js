import { PI,TAU,stone,ivory,rim,grey,iron,glass,onyx,bronze,gold,warm,brick,bay,column,pediment,cap } from './icons-kit.js';

// Footprint morphs from a square into a diamond, using exactly eight
// triangles. The diagonal creases are the building's stainless steel seams.
export function oneWorld(k){
  const R=32.28, lobby=57, roof=417;
  k.block(0,5.56,0,R*2,lobby-5.56,R*2,0x8599a5,.1,5);
  k.block(0,0,0,60.84,5.56,60.84,0x354e61,.25,.32);
  k.four(()=>{
    k.panel([[-R,lobby,R],[R,lobby,R],[0,roof,R]],glass,0,2);
    k.panel([[0,roof,R],[R,lobby,R],[R,roof,0]],glass,0,2);
    for(const s of [-1,1]){
      k.pipe([s*R,lobby,R],[0,roof,R],.32,0xc0d9e3,.22,.4,6);
      k.pipe([s*R,0,R],[s*R,lobby,R],.38,ivory,.12,.39,6);
    }
    k.pipe([0,roof,R],[R,roof,0],.38,0xbad4ea,.45,.42,6);
    for(const y of [57.06,58.26])k.box(0,y,R,64.65,.65,.45,0xbacfdf,.35,.34);
    const entry=R-1.61;
    k.box(0,11.86,R,23.6,13,1,0x354e61,.25,.32);
    k.box(0,2.78,entry,23.6,5.56,.59,0x354e61,.21,.29);
    k.solid(0,0,entry,23.6,5.56,.59);
    for(const sign of [-1,1]){
      const x=sign*11.75;
      k.block(sign*21.96,0,R-1,20.64,5.56,2,0x8599a5,.1,5);
      k.box(x,9.2,R,.62,18.4,1.7,rim,.18,.61);
      k.solid(x,0,R,.62,18.4,1.7);
    }
    k.box(0,18.37,R,24.14,.79,1.9,rim,.14,.38);
    k.box(0,5.65,R+2.05,21.8,.56,4.81,0x9fb3b9,.17,.5);
    k.solid(0,5.37,R+2.05,21.8,.56,4.81);
    k.box(0,5.42,R+4.38,21.8,.18,.16,warm,.82,.2);
    k.close(()=>{
      for(let x=-10;x<=10;x+=2){
        k.box(x,11.86,R+.57,.078,12.6,.13,iron,.15,.52);
        if(x%4===0)k.pipe([x,11,R+.5],[x,5.89,R+4.32],.058,rim,.14,.4,6);
      }
      for(let y=8.4;y<18;y+=2.8)k.box(0,y,R+.56,23.5,.103,.15,0xa1adaf,.04,.5);
      for(let i=-14;i<=14;i++){
        const a=Math.abs(i)>5?0:19;
        k.box(i*2.2,(a+lobby)*.5,R+.17,.133,lobby-a,.37,0x91acbf,.11,.34);
      }
      k.box(0,1.49,entry+.35,12.8,2.98,.2,warm,.57,.08);
      for(let i=-4;i<=4;i++)k.box(i*1.56,1.51,entry+.5,.085,3.02,.15,onyx);
      k.label(0,4.19,entry+.39,9.1,1.23,'ONE WORLD TRADE CENTER','#e5d6b0','#2e3c44','600 64px Arial');
    });
  });
  // Physical cross-sections, including the narrow top. A tilted plane
  // removes each corner progressively, leaving the roof accessible.
  k.solid(0,lobby,0,Math.SQRT2*R,roof-lobby,Math.SQRT2*R,PI/4);
  for(let j=0;j<20;j++){
    const t=j/20,D=(roof-lobby)/20;
    const a=R*(1-t);
    for(const side of [-1,1]){
      k.solid(0,lobby+j*D,side*(R+a)/2,2*a,D,R-a+.01);
      k.solid(side*(R+a)/2,lobby+j*D,0,R-a+.01,D,2*a);
    }
    for(let i=0;i<8;i++){
      const z=a+(i+.5)*(R-a)/8;
      for(const s of [-1,1])if(R-a>.01)
        k.solid(0,lobby+j*D,s*z,2*(R-(i/8)*(R-a)),D,(R-a)/8);
    }
    k.solid(0,lobby+j*D,0,2*a,D,2*a);
  }
  k.at(0,0,PI/4,()=>k.box(0,roof-.13,0,Math.SQRT2*R,.26,Math.SQRT2*R,grey));
  k.round(0,roof,0,12,14.5,iron,.2,.24,20,.74);
  k.solid(0,roof,0,12,14.5);
  for(const y of [418.9,424.1,429.3]){
    k.round(0,y,0,16,.62,rim,.4,.3,28);
    k.solid(0,y,0,16,.62);
  }
  for(let j=0;j<16;j++)k.at(0,0,j*TAU/16,()=>{
    k.pipe([0,roof,15],[0,429.9,15],.17,iron,.21,.33,5);
    if(j%2===0)k.pipe([0,roof,14.7],[0,432,1],.27,ivory,.21,.42,5);
  });
  for(const [y,Y,r,t] of [[431.5,477,2.12,1.65],[477,514,1.65,1.16],[514,539,1.16,.81],[539,541.3,.81,.51]]){
    k.round(0,y,0,r,Y-y,0xb2c6da,.32,.4,10,t/r);
    k.solid(0,y,0,r,Y-y);
    k.round(0,Y-.74,0,t+.37,.74,Y>530?0xff5031:0x98c6ed,.9,.25,10);
  }
  for(let i=0;i<4;i++)k.at(0,0,i*PI/2,()=>{
    k.pipe([0,422,15.3],[0,475,1.15],.112,grey,.03,.36,5);
    for(let y=434;y<510;y+=5.8)k.pipe([-1.54,y,1.47],[1.54,y+5.8,1.47],.088,ivory,.23,.3,4);
  });
}

// The steel ribs of the Oculus land in two narrow rows. Their outside
// tips fan upward and to the sides; the arched skylight links the roots.
export function oculus(k){
  const N=48,halfSpan=52.25;
  function station(t,s){
    const fall=Math.abs(t), a=Math.sqrt(Math.max(0,1-t*t));
    const z=3.15+13.10*a**1.35;
    const x=halfSpan*t, y=6.14+22.8*a;
    const v=Math.min(1,4.1/(y*.62-.1));
    return {
      foot:[x,.1,s*z], edge:[x*(1+.02*v),.1+(y*.62-.1)*v,s*z*(1-.22*v)],
      knuckle:[x*1.02,y*.62,s*z*.78],
      spine:[x,y,s*1.72],
      wing:[x*1.4,11.6+39*a,s*(9+a*17+.4*fall)]
    };
  }
  for(const s of [-1,1]){
    for(let j=0;j<=N;j++){
      const t=(j-N/2)*2/N,a=station(t,s);
      k.pipe(a.foot,a.knuckle,.65,ivory,.085,.12,6,.83);
      k.solid(a.foot[0],0,a.foot[2]-.16*s,.62,3.31);
      k.pipe(a.knuckle,a.spine,.58,rim,.17,.15,6,.76);
      // The cantilever reduces in both width and depth towards the tip.
      k.pipe(a.knuckle,a.wing,.84,rim,.19,.19,5,.115);
      if(j===N)break;
      const b=station(t+2/N,s);
      k.panel([a.foot,b.foot,b.knuckle,a.knuckle],0x71909e,.19,.55);
      k.panel([a.knuckle,b.knuckle,b.spine,a.spine],0x759eb2,.29,.7);
      k.pipe(a.spine,b.spine,.42,rim,.13,.23,8);
      k.pipe(a.edge,b.edge,.18,warm,.95,.2,6);
      if(s===1){
        k.panel([a.spine,b.spine,station(t+2/N,-1).spine,station(t,-1).spine],0x93acb5,.35,.4);
        const half=(b.foot[0]-a.foot[0])/2;
        const bottom=.5*(a.foot[2]+b.foot[2]);
        const top=Math.max(a.spine[1],b.spine[1]);
        // Six shallow boxes preserve the outer silhouette at flight height.
        for(let y=0;y<6;y++){
          k.solid(a.foot[0]+half,top*y/6,0,2*half,top/6,
            2*(y===0?bottom-.28:bottom*Math.min(1,1.21-y*.146)+.18));
        }
      }
      const x=(a.knuckle[0]+b.knuckle[0])*.5;
      const dx=a.wing[0]-a.knuckle[0],dy=a.wing[1]-a.knuckle[1],dz=a.wing[2]-a.knuckle[2];
      for(let u=0;u<6;u++){
        const h=u/6;
        k.solid(x+dx*h,a.knuckle[1]+dy*h,a.knuckle[2]+dz*(h+1/12),
          3.28+Math.abs(dx)/6,dy/6,Math.abs(dz)/6+1.23);
      }
    }
    k.box(s*halfSpan,2.65,0,.72,5.3,7.15,glass,.14,.63);
    k.solid(s*halfSpan,0,0,1.21,5.3,7.15);
    const q=station(s,1),r=station(s,-1);
    k.panel([q.spine,r.spine,r.knuckle,q.knuckle],glass,.19,.63);
    k.panel([q.foot,r.foot,r.knuckle,q.knuckle],glass,.19,.58);
    k.at(s*halfSpan,0,s*PI/2,()=>{
      k.box(0,1.66,.44,6.8,3.32,.36,warm,.52,.21);
      for(let i=-3;i<=3;i++)k.box(i,1.72,.65,.087,3.44,.23,iron,.07,.2);
      k.box(0,3.65,.66,7.8,.37,1.4,rim,.1,.24);
      k.label(0,4.5,.402,6.72,1.02,'O C U L U S','#d2e0e7','#304551','500 79px Arial');
    });
  }
}

export function exchange(k){
  // Broad Street's trading hall faces local +x. The slender Wall Street
  // annex sits behind the north wing, not in front of the colonnade.
  k.block(-1.35,0,7.95,40.9,31.23,42.7,stone,.055,4);
  k.block(11.39,0,31.33,21.03,18.15,4.53,stone,.025,4);
  const plan=[[-21.74,-13.4],[21.79,-13.4],[21.79,-23.94],[-21.74,-35.07]];
  const slice=(pt,y)=>[pt[0],y,pt[1]];
  k.panel(plan.map(p=>slice(p,65)),grey);
  for(let j=0;j<4;j++){
    const a=plan[j],b=plan[(j+1)%4];
    k.panel([slice(a,0),slice(b,0),slice(b,65),slice(a,65)],0xab9983,.055,4);
    for(const y of [5.28,20.91,61.26,64.84])k.pipe(slice(a,y),slice(b,y),.44,stone,.08,.1,6);
  }
  for(let i=0;i<18;i++){
    const w=(21.79+21.74)/18,d=21.67-i*11.13/18;
    k.solid(-21.74+w*(i+.5),0,-13.4-d/2,w,65,d);
  }
  k.block(-4,65,-20.8,31,12,13.1,stone,0,4);
  k.block(-6,77,-20.8,21,9.5,13.2,grey,.08,4);
  k.block(-9,86.5,-20.83,11,6.5,10.7,stone);
  k.at(19.12,10.25,PI/2,()=>{
    k.box(0,16.5,0,35,18.76,.74,0x223748,.07,.45);
    for(let i=-9;i<=9;i++)k.box(i*1.89,16.4,.41,.12,17.84,.18,bronze,.06,.24);
    for(let j=0;j<4;j++)k.box(0,8.1+5.75*j,.39,35,.15,.23,iron);
    k.box(0,6.86,1,38.88,1.54,3.04,ivory,.024,4);
    k.box(0,22.6,1.1,38.6,1.01,2.93,stone,.05,4);
    k.box(0,24.39,1,38.8,2.43,3.22,ivory,.07,4);
    k.label(0,24.3,2.639,32,1.46,'NEW YORK STOCK EXCHANGE','#433529','#d2c7ae','700 56px Georgia,serif');
    k.solid(0,6.06,1,38.84,20.04,3.32);
    pediment(k,2.65,25.73,38.9,6.1,3.6);
    for(let i=-2;i<=2;i++){
      const x=i*6.43;
      k.box(x,3.1,.14,5.34,5.5,.74,grey,.1);
      k.solid(x,0,.32,5.34,6.11,.79);
      for(const side of [-1,1])bay(k,x+side*1.23,2.81,.56,2.15,4.86,1);
    }
    for(let i=0;i<6;i++){
      const x=(i-2.5)*6.42;
      column(k,x,1.56,7.64,14.44,1,ivory,16);
      k.block(x,0,1,2.24,6.84,2.61,stone,.05,4);
      k.close(()=>{
        for(let u=-4;u<=4;u++){
          const t=u*.34;
          k.pipe([x+Math.sin(t),8.77,1.56+Math.cos(t)],
            [x+.85*Math.sin(t),20.04,1.56+.85*Math.cos(t)],.047,stone,.03,.07,5);
        }
        for(const q of [-.7,0,.7])k.sphere(x+q,20.86,2.4,.33,.49,.33,rim,.02,.03,5);
      });
    }
    // An original shallow relief pattern, drawn in code.
    k.close(()=>{
      for(let j=-9;j<=9;j++){
        const h=(10-Math.abs(j))*.372;
        k.box(j*1.49,26.08+h*.45,2.77,1.24,h*.9,.29,ivory,.05,4);
        k.sphere(j*1.49,26.12+h*.91,2.83,.46,.51,.37,rim,.09,.16);
      }
      for(let i=0;i<=32;i++)k.box((i-16)*1.14,25.51,2.84,.43,.35,.48,rim,.03);
    });
  });
  k.at(0,-29.512,PI-.25033,()=>{
    for(let j=0;j<14;j++)for(let i=-4;i<=4;i++)
      bay(k,i*4.69,7.62+j*4.064,.034,2.49,3.1,11*i+j);
  });
  for(const s of [-1,1])k.at(s*21.795,-18,s*PI/2,()=>{
    for(let j=0;j<13;j++)for(const i of [-1,1])bay(k,i*2.31,7+j*4.51,0,1.51,2.82,9*i+j);
  });
  k.at(-21.8,7.36,-PI/2,()=>{
    for(let j=0;j<6;j++)for(let i=-4;i<=4;i++)bay(k,i*4.45,3.1+j*4.7,0,2.68,3.33,i+j);
  });
}


// A walkable, vaulted passage. Both upper quadrants use the same spring
// points for the arch stone, shadowed soffit and collision bands.
export function arch(k){
  const r=4.52,spring=9.32,half=9.46,d=3.16;
  const angle=i=>i*PI/32;
  k.box(0,.008,.18,21.78,.025,16.42,0xbebeaf,.015,7);
  k.box(0,.009,11.3,7.75,.025,9.1,0xbebeaf,.016,7);
  for(const side of [-1,1]){
    k.box(5.91*side,.021,0,.32,.009,16,0x70665c,.027,7);
    for(let i=0;i<3;i++)k.box(7.53*side,.022,side*(4.71+i*.62),4.63,.01,.21,0x6a645b,.04,7);
  }
  for(const side of [-1,1]){
    const x=side*(r+half)*.5;
    k.block(x,0,0,half-r,14.75,d*2,stone,.04,4);
    for(const [y,h,a] of [[.01,.37,.44],[.38,1.16,.19],[1.52,.26,.34],[9.19,.38,.13],[9.58,.16,.07]]){
      k.box(x,y+h*.5,0,half-r+a*2,h,2*(d+a),ivory,.03,4);
      if(y<2)k.solid(x,y,0,half-r+2*a,h,2*(d+a));
    }
  }
  for(let i=0;i<32;i++){
    const a=angle(i),b=angle(i+1);
    const x=r*Math.cos(a),X=r*Math.cos(b),y=spring+r*Math.sin(a),Y=spring+r*Math.sin(b);
    k.panel([[x,y,d],[x,y,-d],[X,Y,-d],[X,Y,d]],grey,.1,4);
    k.solid((x+X)/2,Math.min(y,Y),0,x-X,14.76-Math.min(y,Y),d*2);
    for(const s of [-1,1]){
      k.panel([[x,y,s*d],[X,Y,s*d],[X,14.77,s*d],[x,14.77,s*d]],stone,.06,4);
      const z=s*(d+.17);
      k.panel([[x,y,z],[X,Y,z],[(r+.56)*Math.cos(b),spring+(r+.56)*Math.sin(b),z],
        [(r+.56)*Math.cos(a),spring+(r+.56)*Math.sin(a),z]],i%2?ivory:rim,.03);
      k.pipe([x,y,z],[X,Y,z],.094,ivory,.08,.05,5);
    }
  }
  k.block(0,14.74,0,half*2,6.94,d*2,ivory,.04,4);
  for(const [y,h,w,color] of [[14.8,.26,.24,grey],[15.12,.37,.37,rim],[16.96,.64,.51,stone],[17.51,.27,.84,ivory],[17.9,.58,.62,stone],[21.25,.28,.43,rim],[21.79,.50,.19,stone]]){
    k.box(0,y,0,(half+w)*2,h,(d+w)*2,color,.03,4);
    k.solid(0,y-h/2,0,(half+w)*2,h,(d+w)*2);
  }
  for(const s of [-1,1])k.at(0,0,s===1?0:PI,()=>{
    k.box(0,19.82,d+.058,15.3,2.35,.15,stone,.03,4);
    k.label(0,19.8,d+.144,13.26,1.22,'W A S H I N G T O N','#746857','#c2b398','500 70px Georgia,serif');
    k.box(0,14.14,d+.19,1.08,1.44,.5,ivory,.025,4);
    for(const side of [-1,1]){
      const x=side*6.88;
      k.box(x,6.96,d+.022,3.83,10.25,.19,grey,.07,4);
      k.box(x,6.94,d+.109,3.62,10.1,.14,ivory,.025,4);
      k.box(x,2.79,d+.37,3.43,2,.78,stone,.035,4);
      k.box(x,3.85,d+.42,3.78,.2,.94,rim,.05);
      k.solid(x,1.78,d+.38,3.78,2.25,.96);
      k.close(()=>{
        for(let i=0;i<25;i++){
          const a=i*TAU/25,b=(i+1)*TAU/25;
          k.pipe([x+1.17*Math.cos(a),9.21+1.17*Math.sin(a),d+.24],
            [x+1.17*Math.cos(b),9.21+1.17*Math.sin(b),d+.25],.13,i%2?rim:stone,.01,.04,5);
        }
        for(const u of [-.67,0,.67])
          k.pipe([x+u*.27,4.27,d+.33],[x+u,7.26+Math.abs(u)*.4,d+.39],.075,grey,.1,.1,5);
        for(const v of [-1,1])k.pipe([x,4.4,d+.33],[x+v*1.31,6.25,d+.33],.125,stone,.05,.04,6);
        k.sphere(x,12.99,d+.15,.77,.52,.29,ivory,.06,.03);
      });
    }
    k.close(()=>{
      for(let j=-22;j<=22;j++)k.box(j*.42,17.13,d+.5,.25,.35,.28,rim);
      for(let j=-7;j<=7;j++){
        const x=j*1.228;
        k.sphere(x,16.04,d+.14,.22,.25,.11,grey,.07,0,5);
        for(const v of [-1,1])k.pipe([x,16.12,d+.16],[x+v*.52,16.47,d+.16],.084,rim,.03,.01,4);
      }
    });
  });
}

// The Battery's hollow fort has a transverse public path, closed walls on
// the curved sides and a sheltered arcade along its straight east face.
export function clinton(k){
  const N=38, step=TAU/N;
  const brown=0x8c5742, capstone=0x9e7354;
  k.box(1.03,.005,-.36,56.33,.026,3.76,0xbba98b,.02,7);
  k.round(.68,-.015,0,15.94,.034,0xa99475,.03,7,32);
  for(let i=4;i<=N-4;i++){
    if(i===N/2)continue;
    const a=i*step,u=3.65+26.21*Math.cos(a),z=26.21*Math.sin(a),w=4.39;
    k.at(u,z,PI/2-a,()=>{
      k.block(0,0,0,w+.68,7.14,9.38,brown,.068,4);
      k.box(0,7.28,0,w+.84,.43,9.84,capstone,.03,4);
      k.solid(0,7.1,0,w+.84,.4,9.84);
      k.box(0,7.64,4.53,w+.89,.33,.63,grey,.04,4);
      k.box(0,7.55,-4.55,w-.49,.28,.5,grey,.05);
      for(const v of [-1,1]){
        k.box(0,3.21,v*4.71,2.52,1.86,.077,capstone,.03,4);
        k.box(0,3.28,v*4.78,2.11,1.43,.09,onyx,.04);
        k.box(0,2.44,v*4.82,2.53,.17,.38,stone,.01,4);
        k.close(()=>{
          for(let j=-3;j<=3;j++)k.box(.276*j,3.26,v*4.86,.041,1.43,.033,bronze,.03,.34);
          k.box(0,4.26,v*4.76,.42,.49,.21,stone,.035,4);
        });
      }
    });
  }
  for(const s of [-1,1]){
    // Two wings attached to the circular part. Leave the gate aligned
    // with the real OSM footway (~0.8 m north of the centre).
    k.block(19.36,0,s*10.8-.68,13.59,7.16,17.12,brown,.052,4);
    k.block(19.36,7.13,s*10.8-.68,13.8,.42,17.5,capstone,.04,4);
    for(let i=0;i<5;i++){
      const z=(i*3.16+4)*s-.68;
      k.box(26.18,3.41,z,.21,2.75,1.92,onyx);
      k.box(26.18,4.93,z,.32,.27,2.44,stone,.04,4);
      k.close(()=>k.box(26.31,3.35,z,.13,2.61,.11,bronze));
    }
  }
  for(const [x,z,w,sign] of [[19.48,-.68,13.5,1],[-22.5,0,9.64,-1]]){
    k.block(x,4.45,z,w,3.05,5.24,brown,.07,4);
    k.block(x,7.48,z,w,.065,5.23,capstone,.035,4);
    k.at(x+w*.5*sign,z,sign*PI/2,()=>{
      for(const sign of [-1,1]){
        k.box(2.44*sign,2.37,.08,.62,4.74,.32,stone,.06,4);
        k.solid(2.44*sign,0,.08,.62,4.74,.32);
      }
      k.box(0,4.65,.06,5.64,.47,.52,stone,.05,4);
      k.label(0,5.92,.12,7.28,1.1,'CASTLE CLINTON','#d8c599','#593623');
    });
  }
}

export function jefferson(k){
  k.block(4.24,0,1.1,12.84,17.01,32.74,brick,.05,3);
  k.block(8.19,0,18.45,5.02,19.8,6.51,brick,.05,3);
  k.block(-2,0,5.57,7.18,17,17.61,brick,.05,3);
  k.round(-4.32,0,3.72,6.13,16.66,brick,.02,3,8);
  k.solid(-4.32,0,3.72,6.13,16.66);
  k.round(-4.32,16.66,3.72,6.31,11.75,grey,.07,.32,8,.01);
  for(let i=0;i<4;i++)k.solid(-4.32,16.66+i*2.94,3.72,6.27*(1-i/4),2.94);
  cap(k,4.19,17,1,13.4,33.65,11.72,iron);
  cap(k,8.19,19.8,18.45,5.63,7.08,7.15,grey);
  k.at(10.7,1.7,PI/2,()=>{
    for(let j=0;j<3;j++){
      k.box(0,4.86+j*5.44,.05,32.45,.43,.29,stone,.02,4);
      for(let i=0;i<8;i++){
        const x=(i-3.5)*3.86;
        bay(k,x,2.69+j*5.27,0,2.04,3.16,i+j*2);
        k.box(x+1.78,7.97,.021,.39,15.94,.56,brick,.06,3);
      }
    }
  });
  k.at(6.42,-17.25,0,()=>{
    k.round(0,0,0,4.57,33.8,brick,.08,3,16);
    k.solid(0,0,0,4.57,33.8);
    for(const y of [3,13,15,23.5,24.2,26.8,33.49])k.round(0,y,0,4.78,.37,stone,.06,4,16);
    for(let i=0;i<8;i++)k.at(0,0,TAU*i/8,()=>{
      for(const y of [9.48,19.38])bay(k,0,y,4.47,1.38,5.09,i);
    });
    // Four clock faces. Brass ticks and two black hands are actual geometry.
    k.four(()=>{
      k.pipe([0,30,4.1],[0,30,4.69],2.74,bronze,.06,.24,28);
      k.pipe([0,30,4.65],[0,30,4.74],2.46,0xf4d394,.67,.07,28);
      k.close(()=>{
        for(let i=0;i<12;i++){
          const a=i*PI/6;
          k.pipe([2.18*Math.cos(a),30+2.18*Math.sin(a),4.79],[1.85*Math.cos(a),30+1.85*Math.sin(a),4.79],.1,onyx,0,.2,4);
        }
      });
      k.pipe([0,30,4.85],[-1.04,30.95,4.85],.132,onyx,.03,.2,5);
      k.pipe([0,30,4.86],[1.49,31.20,4.86],.09,onyx,.03,.2,5);
    });
    k.round(0,33.8,0,5.12,15.04,0x48515a,.11,.19,8,.12);
    for(let i=0;i<6;i++)k.solid(0,33.8+i*2.5,0,5.12*(1-i*.148),2.51);
    k.round(0,48.84,0,.59,3.16,gold,.24,.42,8,.05);
    k.solid(0,48.84,0,.59,3.16);
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      k.pipe([Math.sin(a)*5.12,33.8,Math.cos(a)*5.12],[Math.sin(a)*.61,48.84,Math.cos(a)*.61],.12,gold,.13,.33,5);
    }
  });
}

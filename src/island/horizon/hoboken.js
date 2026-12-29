// Hoboken Terminal. The quay edge and the two boarding walks follow
// the project's OSM extract. The ferry bays, copper, rooflights and
// clockwork are a scaled architectural interpretation for the game.
import * as T from 'three';
import {Earcut} from 'three/src/extras/Earcut.js';
import {COMMON,env} from '../../shaders.js';

// A local frame with u along the facade, v pointing out over the river.
function bay(x,z,X,Z){
  const w=Math.hypot(X-x,Z-z),tx=(X-x)/w,tz=(Z-z)/w;
  const at=(u,v,y=0)=>({x:x+tx*u-tz*v,z:z+tz*u+tx*v,y,tx,tz});
  return {at,w};
}
const edge=[[-3612.6,2417.7],[-3588.8,2373.3],[-3569.8,2331.3],[-3553.9,2286.3]];
const dark=0x303734,trim=0x9f8b6c,stone=0xb59b78,bronze=0x715336,verdigris=0x497266;

// One indexed mesh for sloping sheets, glazing, bezels and ivory dials.
// The main field of copper and the clock do not share a night exposure.
function sheets(){
  const pos=[],nor=[],tint=[],lit=[],copper=[],indices=[];
  function facet(verts,colour,light=0,standing=false){
    const [a,b,c]=verts;
    const u=new T.Vector3(b.x-a.x,b.y-a.y,b.z-a.z);
    const v=new T.Vector3(c.x-a.x,c.y-a.y,c.z-a.z);
    const n=u.cross(v).normalize(),offset=pos.length/3;
    for(const p of verts){
      pos.push(p.x,p.y,p.z);
      copper.push(standing?1:0);
      nor.push(Math.round(n.x*127),Math.round(n.y*127),Math.round(n.z*127));
      tint.push(colour>>16,(colour>>8)&255,colour&255);
      lit.push(light>>16,(light>>8)&255,light&255);
    }
    for(let j=1;j<verts.length-1;j++)indices.push(offset,offset+j,offset+j+1);
  }
  function finish(group){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('normal',new T.Int8BufferAttribute(nor,3,true));
    geo.setAttribute('tint',new T.Uint8BufferAttribute(tint,3,true));
    geo.setAttribute('lit',new T.Uint8BufferAttribute(lit,3,true));
    geo.setAttribute('copper',new T.Uint8BufferAttribute(copper,1));
    geo.setIndex(indices);
    const mat=new T.ShaderMaterial({
      name:'Hoboken • copper seams and frosted glass',uniforms:{...env},side:T.DoubleSide,
      vertexShader:`
        attribute vec3 tint, lit;
        attribute float copper;
        varying vec3 p,base,inside;
        flat varying vec3 n;
        flat varying float standing;
        void main(){
          p=position;n=normal;base=tint;inside=lit;standing=copper;
          gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
          // A single depth step keeps the sheet in front of the base
          // plane at harbour distances, even when it is subpixel thin.
          gl_Position.z-=standing*1.2e-7*gl_Position.w;
        }`,
      fragmentShader:COMMON+`
        varying vec3 p,base,inside;
        flat varying vec3 n;
        flat varying float standing;
        void main(){
          vec3 face=normalize(gl_FrontFacing?n:-n);
          float patina=vnoise(p.xz*.15+p.y*.24);
          float up=max(0.,face.y);
          vec3 metal=base*(.87+.23*patina);
          if(standing>.5){
            vec2 q=mat2(.886,.464,-.464,.886)*(p.xz-vec2(-3675.,2382.));
            vec2 unit=q/vec2(1.19,5.74);
            vec2 fw=max(fwidth(unit),vec2(.008));
            vec2 seam=1.-smoothstep(vec2(.013),.07+fw*.61,abs(fract(unit)-.5));
            seam*=1.-smoothstep(vec2(.12),vec2(.69),fw);
            float tile=vnoise(q*.036);
            float joint=hash21(floor(unit));
            metal=mix(vec3(.168,.245,.225),vec3(.431,.515,.412),tile);
            metal*=.76+.298*patina+.14*mix(joint,.5,smoothstep(.25,1.,fw.x));
            metal+=vec3(.089,.095,.081)*seam.x-vec3(.111,.084,.074)*seam.y;
          }
          metal=mix(metal,SNOW,uSnow*up*(.55+.45*patina));
          float s=max(.0,dot(face,uSunDir));
          vec3 eye=p-cameraPosition;
          vec3 outLight=metal*(mix(uGndCol,uSkyCol,.52+up*.48)+s*uSunCol*sunShadow(p,face));
          float gloss=max(0.,dot(reflect(normalize(eye),face),uSunDir));
          outLight+=vec3(.22,.209,.184)*pow(gloss,36.)*(1.-uNight);
          outLight+=inside*uNight*(.94+.13*patina);
          gl_FragColor=vec4(applyFog(outLight,length(eye)),1.);
        }`
    });
    const mesh=new T.Mesh(geo,mat);
    mesh.name='Hoboken • clock, train sheds and ferry hall';
    mesh.layers.enable(1);
    mesh.matrixAutoUpdate=false;
    group.add(mesh);
  }
  return {facet,finish};
}

function solid(piers,at,u0,u1,v0,v1,m,h){
  const corners=[at(u0,v0),at(u0,v1),at(u1,v1),at(u1,v0)];
  piers.push({p:corners.flatMap(q=>[q.x,q.z]),m,h});
}

// The sill, sloping sides and cap form a continuous section. Match the
// landing surfaces with strips, instead of sealing air above the eaves.
function lantern(kit,facet,piers,at,along,far,v,span,y,rise,bays){
  const sill=y+.53,cap=y+rise;
  const centre=(along+far)*.5,width=far-along;
  kit.tower(at(centre,v),y,sill,width,span*2,dark);
  solid(piers,at,along,far,v-span,v+span,y,sill);
  const bands=Math.ceil((cap-sill)/.16);
  for(let j=0;j<bands;j++){
    const half=span*(1-j/bands);
    solid(piers,at,along,far,v-half,v+half,sill+(cap-sill)*j/bands,sill+(cap-sill)*(j+1)/bands);
  }
  const step=width/bays;
  for(const u of [along,far]){
    facet([at(u,v-span,sill),at(u,v+span,sill),at(u,v,cap)],0x416055,0x0e160f);
  }
  for(let j=0;j<=bays;j++){
    const u=along+j*step;
    for(const sign of [-1,1]){
      const on=(x,t)=>at(x,v+sign*span*t,cap+(sill-cap)*t);
      if(j<bays){
        const frame=j===0||j===bays-1||!(j%8);
        const pane=frame?0x3a5c53:[0x6c878b,0x82918e,0x637f86,0x839791][j%4];
        const glow=frame?0x0d1819:[0x57412a,0x261f19,0x423426,0x544331][j%4];
        facet([on(u,0),on(u,1),on(u+step,1),on(u+step,0)],pane,glow);
      }
      kit.beam(on(u,0),on(u,1),.21,verdigris);
    }
  }
  kit.tower(at(centre,v),cap-.07,cap+.17,width+.3,.63,bronze);
  solid(piers,at,along-.15,far+.15,v-.315,v+.315,cap-.07,cap+.17);
  for(const s of [-1,1]){
    kit.tower(at(centre,v+s*span*.55),sill+.45*(cap-sill)-.06,sill+.45*(cap-sill)+.08,width,.17,dark);
  }
}

// Raised timber landing, black rub strip, pile caps and mooring bitts.
// The original 2.4 m wide boarding walks remain clear down their centres.
function landing(kit,piers,lamps,a,b,width,top){
  const {at,w}=bay(...a,...b),half=width*.5;
  const steel=0x272923,wood=0x715640;
  kit.tower(at(w/2,0),top-.57,top,w,width,0x836d55);
  solid(piers,at,0,w,-half,half,0,top);
  const bays=Math.ceil(w/5.2);
  for(const s of [-1,1]){
    kit.tower(at(w/2,s*half),top-.83,top-.31,w,.38,wood);
    kit.tower(at(w/2,s*(half+.08)),top-.51,top-.25,w,.45,steel);
    for(let j=0;j<=bays;j++){
      const u=.32+(w-.64)*j/bays;
      kit.tower(at(u,s*(half-.32)),-.67,top+.42,.61,.63,wood);
      kit.tower(at(u,s*(half-.32)),top+.42,top+.59,.66,.68,trim);
      if(j>0&&j<bays)kit.tower(at(u,s*(half+.21)),-.35,top-.08,.51,.39,steel);
    }
  }
  for(let j=1;j<bays*2;j++)kit.tower(at(j*w/(bays*2),0),top-.03,top+.04,.12,width-.6,wood);
  const signal=at(w-.45,half-.32);
  solid(piers,at,w-.61,w-.29,half-.48,half-.16,top,top+1.7);
  kit.tower(signal,top+.59,top+1.7,.28,.28,dark);
  lamps.push(signal.x,top+1.74,signal.z);
}

function clock(kit,facet,piers){
  for(let j=0;j<4;j++){
    const tx=Math.cos(Math.PI*j/2),tz=Math.sin(Math.PI*j/2);
    const at=(x,z,y)=>({tx,tz,x:-3675+tx*x-tz*z,z:2382+tx*z+tz*x,y});
    // Four louvered shafts, limestone shoulders and a projecting cornice.
    for(const s of [-1,1]){
      kit.tower(at(s*4.3,4.48),25,44,.67,.68,trim);
      kit.tower(at(s*4.98,5.43),46,55,.76,.68,verdigris);
    }
    for(let k=-1;k<=1;k++){
      kit.tower(at(k*2.36,4.59),26.3,42.4,1.78,.35,dark);
      kit.tower(at(k*2.36,4.8),26.6,42.2,1.37,.18,verdigris);
      for(let y=28;y<=42;y+=2.6)kit.tower(at(k*2.36,4.96),y,y+.37,1.58,.38,dark);
    }
    for(const [h,w] of [[25,11.7],[43.5,4.9],[45.6,6.3],[55,6.4],[57.8,6.2]]){
      kit.tower(at(0,w),h-.37,h+.14,w*2+.54,.65,j%2?trim:stone);
    }
    // Brass ring and hour marks stand off the original game clock. The
    // hands are fixed scenery; the terminal does not show device time.
    const ray=(a,r,v)=>at(Math.sin(a)*r,v,50.5+Math.cos(a)*r);
    const n=32;
    for(let k=0;k<n;k++){
      const start=k*2*Math.PI/n,end=(k+1)*2*Math.PI/n;
      facet([ray(start,3.74,5.39),ray(start,3.74,5.94),ray(end,3.74,5.94),ray(end,3.74,5.39)],dark);
      facet([ray(start,3.74,5.94),ray(start,3.21,5.94),ray(end,3.21,5.94),ray(end,3.74,5.94)],0xc49856,0x514025);
      facet([at(0,5.91,50.5),ray(start,3.22,5.91),ray(end,3.22,5.91)],0xf4dfac,0xeab875);
    }
    for(let k=0;k<12;k++){
      const a=k*Math.PI/6;
      kit.beam(ray(a,k%3?2.66:2.32,6.08),ray(a,3.16,6.08),k%3?.23:.37,dark);
    }
    for(const [a,r] of [[-1.02,1.94],[.94,2.55]])kit.beam(ray(a,-.29,6.16),ray(a,r,6.16),.38,dark);
    // Faceted copper lantern, broad lower eave and ribs along the hips.
    const pitch=[[58,6.08],[64,3.71],[68,2.21],[72,1.06]];
    for(let k=1;k<pitch.length;k++){
      const [h,w]=pitch[k-1],[H,W]=pitch[k];
      facet([at(-w,w,h),at(w,w,h),at(W,W,H),at(-W,W,H)],k%2?0x456c60:0x365d58,0x0b201d);
      kit.beam(at(-w,w,h),at(-W,W,H),.26,trim);
      kit.beam(at(0,w,h),at(0,W,H),.21,verdigris);
    }
    if(!j)for(let k=1;k<pitch.length;k++){
      const [h,w]=pitch[k-1],[H,W]=pitch[k];
      for(let v=h;v<H;v+=.5){
        const half=w+(W-w)*(v-h)/(H-h);
        solid(piers,at,-half,half,-half,half,v,v+.5);
      }
    }
  }
}

function hall(kit,facet,piers,lamps){
  // Include the short return and south vestibule. Leaving their original
  // unglazed windows made a bright orange patch at the end of the hall.
  const walls=[[-3633.4,2438.3],[-3620,2413.2],...edge];
  for(let k=1;k<walls.length;k++){
    const {w,at}=bay(...walls[k-1],...walls[k]);
    const n=Math.round(w/11),cell=w/n;
    // Outer cornice, copper gutter and limestone string courses.
    for(const [y,H,d,c] of [[1.74,.44,.92,dark],[14.16,.43,.75,stone],[15.73,.82,1.34,trim],[16.55,1.48,1.64,verdigris]]){
      kit.tower(at(w/2,.28),y,y+H,w+.1,d,c);
    }
    for(let j=0;j<=n;j++){
      const u=j*cell;
      kit.tower(at(u,.49),0,16.41,.94,1.13,stone);
      kit.tower(at(u,.5),9.61,10.46,1.4,1.32,trim);
      kit.tower(at(u,.41),16.4,20.69,1.04,1.31,verdigris);
      kit.tower(at(u,.43),20.69,20.94,1.17,1.43,trim);
      if(!j)continue;
      const mid=u-.5*cell;
      const light=[0xb87b3d,0x64472f,0x8f5426,0xc69555][(k+j)%4];
      // Recessed arched glazing with fanlights over the ferry gates.
      const glass=(x,h)=>at(mid+x,.2,h);
      const radius=cell*.47;
      const arch=(a)=>glass(Math.cos(a)*radius,9.35+Math.sin(a)*4.13);
      const sill=glass(0,9.35);
      for(let a=0;a<10;a++){
        const p=arch(a*Math.PI/10),q=arch((a+1)*Math.PI/10);
        facet([sill,p,q],0x49616a,a%2?0x613c23:0x764a28);
        const r={...p,x:p.x-.32*p.tz,z:p.z+.32*p.tx};
        const s={...q,x:q.x-.32*q.tz,z:q.z+.32*q.tx};
        kit.beam(r,s,.46,stone);
        if(a>0&&!(a%2))kit.beam(at(mid,.37,9.35),r,.14,dark);
      }
      for(let t=0;t<4;t++){
        const x=radius*(t*.5-1),X=x+.5*radius;
        facet([glass(x,1.78),glass(X,1.78),glass(X,9.35),glass(x,9.35)],t%2?0x3b5055:0x2d414c,t===1?0x543627:light);
        if(t)kit.tower(at(mid+x,.47),1.78,9.56,.25,.39,dark);
      }
      for(const y of [3.7,6.04,9.21])kit.tower(at(mid,.49),y,y+.26,cell-.87,.38,dark);
      kit.tower(at(mid,1.14),3.91,4.17,cell*.77,2.29,verdigris);
      if(j%2){
        const lightAt=at(u,1.24);
        kit.tower(lightAt,9.1,9.64,.39,.41,bronze);
        lamps.push(lightAt.x,9.28,lightAt.z);
      }
    }
    if(k>2){
      lantern(kit,facet,piers,at,4,w-4,-12,6.5,20,4.47,Math.round(w/3.6));
      for(const v of [-4.1,-20])kit.tower(at(.5*w,v),20,20.48,w-.12,.42,verdigris);
    }
    // A continuous pile-supported apron at the foot of the arcade.
    const end=w+.16;
    kit.tower(at(w/2,1.41),.96,1.81,w+.32,4.25,0x6f6252);
    kit.tower(at(w/2,3.43),.74,1.6,w+.32,.5,0x3c3026);
    solid(piers,at,-.16,end,-.72,3.69,0,1.81);
    for(let j=0;j<2*n;j++){
      const u=(j+.5)*cell/2;
      for(const v of [1.75,3.35])kit.tower(at(u,v),-.54,1.08,.51,.55,0x322a21);
      kit.tower(at(u,3.43),0,2.03,.48,.7,0x4b3828);
    }
  }
  // The south pier consists of two original path segments with a short
  // gap. Use their common bearing and extend into the seawall at the root.
  landing(kit,piers,lamps,[-3664.38,2443.19],[-3671.21,2511.9],4.9,1.76);
  landing(kit,piers,lamps,[-3608.02,2406.83],[-3587.81,2417.66],4.8,1.74);
  for(const [k,frac,length] of [[1,.86,14.3],[2,.61,11.94],[3,.43,13.11]]){
    const {w,at}=bay(...edge[k-1],...edge[k]);
    const a=at(frac*w,3.21),b=at(frac*w,length);
    landing(kit,piers,lamps,[a.x,a.z],[b.x,b.z],4.37,1.72);
  }
}

export function terminalDetails(group,kit,lamps,piers,sections){
  const {facet,finish}=sheets();
  const roof=sections.find(b=>b.site===-2&&b.h===20&&b.kind===8);
  if(roof){
    const ring=roof.p,faces=Earcut.triangulate(ring,[],2);
    const vertex=i=>({x:ring[2*i],y:20.12,z:ring[2*i+1]});
    for(let i=0;i<faces.length;i+=3){
      facet([vertex(faces[i]),vertex(faces[i+1]),vertex(faces[i+2])],0x38544a,0x040b0d,true);
    }
    piers.push({p:ring,m:19.98,h:20.12});
    for(let j=0,k=ring.length-2;j<ring.length;k=j,j+=2){
      const {w,at}=bay(ring[k],ring[k+1],ring[j],ring[j+1]);
      kit.tower(at(w*.5,0),19.8,20.4,w+.24,.52,verdigris);
    }
  }
  hall(kit,facet,piers,lamps);
  clock(kit,facet,piers);

  // The waiting hall, bell support and train sheds have separate ridges.
  const north=bay(-3707,2408,-3658,2408);
  lantern(kit,facet,piers,north.at,0,north.w,0,6.91,20,5.6,13);
  const mid=bay(-3651,2354,-3623,2308);
  lantern(kit,facet,piers,mid.at,1,mid.w-1,7.8,6.71,20,4.06,15);
  for(let j=0;j<7;j++){
    const z=2345+j*13;
    const west=bay(-3886,z,-3721,z);
    lantern(kit,facet,piers,west.at,0,west.w,0,2.35,14,1.31,22);
  }
  // The eighth cap tapers to a notch. Keep its opening set back
  // from the oblique edge instead of repeating the full shed width.
  const end=bay(-3886,2435,-3788,2435);
  lantern(kit,facet,piers,end.at,0,end.w,0,.84,14,1.04,13);
  finish(group);
}

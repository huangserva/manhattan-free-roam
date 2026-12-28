// Shared masonry, glazing and sign illuminations for the island landmarks.
// Coordinates stay local until the very last transform. One opaque batch
// per shell and one for nearby carved work, regardless of its trim count.
import * as T from 'three';
import { atlas } from './horizon/optics.js';
import { COMMON, env } from '../shaders.js';
import { Shell } from './icons-pack.js';

export const PI=Math.PI, TAU=2*PI;
export const stone=0xc8bca9, ivory=0xe1dbce, rim=0xf1ede2, grey=0x746f6a;
export const onyx=0x2e3032, iron=0x344047, glass=0x344d5b, bronze=0x604831;
export const gold=0xd9ad70, warm=0xffc381, brick=0x904738, copper=0x437e71;

export function iconMaterial(surfaces='',uniforms={},projection=''){
  return new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{...env,...uniforms},
    vertexShader:`
      attribute vec3 shade;
      attribute vec2 fx;
      varying vec3 vp, wn, wp, albedo;
      centroid varying vec2 traits;
      flat varying float surfaceKind;
      void main() {
        vp = position;
        #ifdef USE_INSTANCING
          mat4 frame=modelMatrix*instanceMatrix;
        #else
          mat4 frame=modelMatrix;
        #endif
        wp = (frame*vec4(position,1.)).xyz;
        wn = mat3(frame)*normal;
        albedo=shade;
        traits=fx;
        surfaceKind=floor(fx.y+.001);
        gl_Position = projectionMatrix * viewMatrix * vec4(wp,1.);
      }`,
    fragmentShader:COMMON+`
      varying vec3 vp, wn, wp, albedo;
      centroid varying vec2 traits;
      flat varying float surfaceKind;
      float stripe(float x,float halfWidth) {
        float aa = max(.001, fwidth(x)*.52);
        return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(fract(x+.5)-.5));
      }
      ${atlas}
      ${surfaces}
      ${projection}
      void main(){
        vec3 n=normalize(wn)*(gl_FrontFacing?1.:-1.);
        vec3 eye=normalize(cameraPosition-wp), r=reflect(-eye,n);
        float dist=length(cameraPosition-wp);
        float edge=1.-abs(dot(n,eye));
        // The Flatiron packs a pane ID (up to 5919) into the same field
        // as emission. A sub-pixel MSAA triangle can extrapolate the
        // packed UV beyond its edge. Never interpolate the material ID.
        float metal=traits.y, kind=surfaceKind, glow=traits.x;
        float altitude=smoothstep(-.08,.77,r.y);
        float light=max(.0,dot(r,uSunDir));
        vec3 reflection=mix(vec3(.09,.14,.19),vec3(.5,.72,.91),altitude);
        float face=abs(dot(n,vec3(.92,.12,.38)));
        float up=max(.0,n.y);
        float lamp=exp(-.25*max(.0,wp.y-5.));
        vec3 spill=(.35+.65*face)*vec3(1.,.735,.51)*(.37+.38*lamp);
        float ambient=.63+.37*smoothstep(.0,2.,vp.y);
        vec3 col=albedo;
        ${surfaces ? 'if(kind>7.5){col=tradeFace(kind,vec2(glow,(metal-kind)*100.),n,eye,r,dist);} else' : ''}
        if(kind>1.5 && kind<2.5){
          // Each of the tower's triangular facets catches a different slice
          // of the sky. The lighting grid is fixed in building coordinates.
          vec2 q=vec2((vp.x*sign(wn.z)-vp.z*sign(wn.x))*.661,vp.y/4.10);
          float row=stripe(q.y,.083), bay=stripe(q.x,.035);
          float room=hash21(vec2(floor(q.x*.43),floor(q.y))+27.2);
          float lighted=smoothstep(.46,.59,room)*(.48+.52*hash21(floor(q)+.17));
          float skyDeck=smoothstep(382.,385.,vp.y)*(1.-smoothstep(399.,400.,vp.y));
          lighted=max(lighted,.75*skyDeck);
          float shades=1.-.7*smoothstep(.54,.88,fract(q.y));
          lighted*=mix(shades,.8,smoothstep(.26,.86,fwidth(q.y)));
          lighted=mix(lighted,.31,smoothstep(.8,2.1,fwidth(q.x)));
          vec3 tint=mix(vec3(.53,.76,1.),vec3(1.,.75,.45),hash21(floor(q)+.34));
          float height=smoothstep(60.,420.,vp.y);
          float roofLine=.025+.16*hash21(vec2(floor(atan(r.x,r.z)*42.)));
          float openSky=smoothstep(roofLine-.03,roofLine+.03,r.y+.38*height);
          vec3 panel=mix(vec3(.205,.33,.44),vec3(.68,.84,.99),.38*height+.62*openSky);
          vec3 day=panel*(.56+.55*face)+pow(light,96.)*vec3(.8,.73,.61);
          vec3 night=vec3(.048,.091,.159)*(.66+height+face)+lighted*tint*(.31+.34*face);
          col=mix(day,night,uNight)*(1.-.41*row-.25*bay);
          col+=vec3(.51,.68,.91)*pow(edge,3.)*.32;
          // Actual city masses across from the glazed facets. Thin
          // alternating bands of shaded offices survive at aerial scale.
          float distant=aloft()*smoothstep(55.,185.,wp.y+dist*.09);
          if(distant>.001){
            vec2 dir=normalize(r.xz+vec2(.0001));
            float reach=0.;
            for(int j=0;j<9;j++){
              float d=45.+float(j*j)*13.;
              vec2 uv=chartUV(wp.xz+d*dir);
              float target=heightAt(textureLod(uHarbor,uv,.28).r);
              reach=max(reach,survey(uv)*smoothstep(-6.,15.,target-wp.y-r.y*d));
            }
            float key=hash21(floor(q)+vec2(.485,.831));
            float bands=hash21(vec2(dot(floor(n.xz*10.),vec2(6.,3.)),floor(q.y)));
            float blind=(bands-.5)*.068+(key-.5)*.071;
            float sheen=vnoise(vec2(r.x*16.+r.z*18.,r.y*39.));
            float sky=smoothstep(-.20,.13,r.y+.21*height)*(1.-.76*reach);
            vec3 pale=mix(vec3(.115,.185,.238),vec3(.529,.642,.718),height);
            pale+=vec3(.199,.183,.15)*(sky-.31)+vec3(.091,.128,.155)*(face-.28);
            pale+=blind+vec3(.082,.072,.044)*smoothstep(.54,.89,sheen);
            pale+=uSunCol*.48*pow(light,86.);
            pale*=1.-.16*row-.077*bay;
            float band=step(.15,bands);
            vec3 office=mix(vec3(.951,.714,.432),vec3(.672,.824,.937),step(.5,bands));
            vec3 dark=mix(vec3(.025,.049,.068),vec3(.085,.136,.175),sky);
            dark+=office*(.68*lighted+.096*skyDeck)*(.38+.62*band)*(1.-.41*row-.26*bay);
            col=mix(col,mix(pale,dark,uNight),distant);
          }
        } else {
          vec2 local=vec2(vp.x+vp.z, vp.y);
          if(kind>2.5 && kind<3.5) {
            vec2 p=local*vec2(1.85,4.2);
            p.x+=.5*mod(floor(p.y),2.);
            float mortar=max(stripe(p.x,.026),stripe(p.y,.037));
            col*=1.+(hash21(floor(p))-.5)*.205;
            col=mix(col,vec3(.61,.52,.44),mortar*.66);
            metal=.07;
          } else if(kind>3.5 && kind<4.5) {
            vec2 p=vec2(vp.x+vp.z,vp.y*1.62);
            p.x+=.5*mod(floor(p.y),2.);
            float joint=max(stripe(p.x,.008),stripe(p.y,.015));
            col*=1.+(hash21(floor(p))-.5)*.065-joint*.27;
            metal=.02;
          } else if(kind>4.5 && kind<5.5) {
            float fins=cos((vp.x+vp.z)*5.5);
            col*=.72+.24*fins;
            metal=.37;
          } else if(kind>5.5 && kind<6.5) {
            float turn=dot(n,vec3(sin(uTime*.69),0.,cos(uTime*.69)));
            glow+=pow(max(turn,.0),14.)*1.27;
            metal=.25;
          } else if(kind>6.5){
            vec2 p=vp.xz*vec2(.92,1.61);
            p.x+=.5*mod(floor(p.y),2.);
            float joint=max(stripe(p.x,.009),stripe(p.y,.016));
            col*=1.+(hash21(floor(p))-.5)*.17-joint*.26;
            metal=.017;
          }
          vec2 g=local+vec2(-vp.z*.7,vp.x*.29);
          float grain=(vnoise(g*32.)-.5)*.083+(vnoise(g*6.)-.5)*.052;
          float snow=snowOn(n,wp,.86)*(1.-smoothstep(.06,.42,glow));
          col=mix(col,SNOW,snow);
          col*=1.+grain*(1.-smoothstep(8.,80.,dist))*(1.-metal);
          vec3 lit=min(lambert(n,wp),mix(vec3(2.3),vec3(.83,.65,.54),uNight))*ambient + spill*uNight;
          col*=lit;
          col+=metal*(reflection*(.34+.35*edge)*mix(1.,.36,uNight)
            +uSunCol*pow(light,44.)*.68)*(1.-snow);
          col+=albedo*glow*mix(.13,1.,uNight);
        }
        ${projection ? 'col=projectLantern(col,vp,wp,n);' : ''}
        gl_FragColor=vec4(applyFog(col,dist),1.);
      }`
  });
}

// Vertical sign panels and entrance lettering are drawn with local system
// fonts. No remote requests, supplied photographs or copied logos.
export function signAtlas(){
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');
  const rows=12,w=768,h=102;
  canvas.width=w*2;canvas.height=h*rows;
  const ctx=canvas.getContext('2d');
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.NoColorSpace;
  texture.anisotropy=4;
  const material=new T.ShaderMaterial({
    uniforms:{map:{value:texture},day:env.uNight,haze:env.uFogCol,density:env.uFogDensity},
    vertexShader:`
      varying vec2 st; varying float depth;
      void main() {
        st=uv;
        vec4 p=modelViewMatrix*vec4(position,1.);
        depth=length(p.xyz);gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 st; varying float depth;
      uniform sampler2D map; uniform float day,density; uniform vec3 haze;
      void main(){
        vec4 col=texture2D(map,st);
        if(col.a<.45)discard;
        float f=depth*density;
        gl_FragColor=vec4(mix(haze,col.rgb*(.93+.16*day),exp(-f*f)),1.);
      }`
  });
  const labels=new Map();
  function stamp(text,color,bg,font){
    const key=[text,color,bg,font].join(':');
    if(labels.has(key))return labels.get(key);
    let i=labels.size;
    if(i>=rows*2)throw new RangeError('Island sign atlas is full');
    const x=w*(i%2),y=h*Math.floor(i/2);
    ctx.save();
    ctx.fillStyle=bg;ctx.fillRect(x,y,w,h);
    ctx.fillStyle=color;ctx.font=font||'bold 78px Georgia,serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.translate(x+w/2,y+h*.53);
    ctx.scale((w*.90)/Math.max(1,ctx.measureText(text).width),1);
    ctx.fillText(text,0,0);
    ctx.restore();
    texture.needsUpdate=true;
    const uv=[(x+4)/canvas.width,1-(y+h-3)/canvas.height,(x+w-4)/canvas.width,1-(y+3)/canvas.height];
    labels.set(key,uv);return uv;
  }
  return {stamp,material,dispose(){texture.dispose();material.dispose();}};
}

export function worldPoint(site,x,z){
  const c=Math.cos(site.angle),s=Math.sin(site.angle);
  return [site.x+c*x-s*z,site.z+s*x+c*z];
}

export class Kit {
  constructor(site,contacts,material,atlas){
    this.root=new T.Group();this.root.name=site.n;
    this.root.position.set(site.x,0,site.z);
    this.root.rotation.y=-site.angle;
    this.site=site;this.field=contacts;
    this.material=material;this.atlas=atlas;
    this.main=new Shell();this.detail=new Shell();this.b=this.main;
    this.shapes=[];this.signs={p:[],uv:[],i:[]};
    this.x=0; this.z=0; this.a=0;
  }
  pos(x,y,z){
    const s=Math.sin(this.a),c=Math.cos(this.a);
    return [this.x+x*c+z*s,y,this.z-x*s+z*c];
  }
  at(x,z,a,fn){
    const prev=[this.x,this.z,this.a];
    const v=this.pos(x,0,z);
    this.x=v[0];this.z=v[2];this.a+=a;
    fn();
    [this.x,this.z,this.a]=prev;
  }
  close(fn){
    const b=this.b;this.b=this.detail;
    fn();
    this.b=b;
  }
  four(fn){for(let i=0;i<4;i++)this.at(0,0,i*PI/2,()=>fn(i));}
  box(x,y,z,w,h,d,color,lum=0,metal=0,rot=0){
    this.b.box(...this.pos(x,y,z),w,h,d,color,lum,metal,this.a+rot);
  }
  pipe(A,B,r,color,lum=0,metal=0,n=8,top=1){
    this.b.tube(...this.pos(...A),...this.pos(...B),r,color,lum,metal,n,top);
  }
  round(x,y,z,r,h,color,lum=0,metal=0,n=16,top=1){
    this.pipe([x,y,z],[x,y+h,z],r,color,lum,metal,n,top);
  }
  sphere(x,y,z,rx,ry,rz,color,lum=0,metal=0,n=8){
    this.b.orb(...this.pos(x,y,z),rx,ry,rz,color,lum,metal,n);
  }
  // Flat faces for folded walls, tympana and vaults. Either side is lit
  // according to its normal; keep the first three corners non-collinear.
  panel(arr,color,lum=0,metal=0){
    const q=arr.map(v=>this.pos(...v)),p=this.b;
    const A=q[0],B=q[1],C=q[2];
    const ax=B[0]-A[0],ay=B[1]-A[1],az=B[2]-A[2];
    const bx=C[0]-A[0],by=C[1]-A[1],bz=C[2]-A[2];
    const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;
    const len=Math.hypot(x,y,z);
    if(len<1e-7)return;
    const base=p.start(q.length,q.length-2,color,lum,metal);
    for(const v of q)p.vertex(v[0],v[1],v[2],x/len,y/len,z/len);
    for(let i=2;i<q.length;i++)p.tri(base,base+i-1,base+i);
  }
  // Standalone collision remains live when distant decorative meshes are culled.
  solid(x,y,z,w,h,d,rot=0){
    if(!this.field)return;
    const [u,_,v]=this.pos(x,y,z);
    const [X,Z]=worldPoint(this.site,u,v);
    this.shapes.push(d===undefined?
      this.field.post(this.site.id,X,y,Z,w,h):
      this.field.box(this.site.id,X,y,Z,w,h,d,this.a-this.site.angle+rot));
  }
  block(x,y,z,w,h,d,color,lum=0,metal=0){
    this.box(x,y+h*.5,z,w,h,d,color,lum,metal);
    this.solid(x,y,z,w,h,d);
  }
  label(x,y,z,w,h,text,color,bg,font,vertical=false){
    if(!this.atlas)return;
    const p=this.signs,j=p.p.length/3;
    const [a,b,c,d]=this.atlas.stamp(text,color,bg,font);
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]])p.p.push(...this.pos(x+u*w*.5,y+v*h*.5,z));
    p.i.push(j,j+1,j+2,j,j+2,j+3);
    p.uv.push(...(vertical?[c,b,c,d,a,d,a,b]:[a,b,c,b,c,d,a,d]));
  }
  build(){
    const near=new T.Group();near.name='Carving and type';
    this.root.add(near);
    for(const [batch,group,name] of [[this.main,this.root,'Structure'],[this.detail,near,'Trim']]){
      if(!batch.indices)continue;
      const g=batch.geometry();
      const m=new T.Mesh(g,this.material);m.name=name;
      if(group===this.root)m.layers.enable(1);
      group.add(m);
    }
    const p=this.signs;
    if(p.i.length){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p.p,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(p.uv,2));g.setIndex(p.i);
      const m=new T.Mesh(g,this.atlas.material);m.name='Lettering';near.add(m);
    }
    return {site:this.site,root:this.root,near,shapes:this.shapes};
  }
}


// A frontal classical bay, centered at (x,y,z), faces local +z.
export function bay(k,x,y,z,w,h,i=0){
  const lit=Math.abs(Math.sin(23.79*i+.117))>.57;
  k.box(x,y,z,w,h,.16,0x493a33);
  k.box(x,y,z+.064,w-.19,h-.17,.11,lit?0xf2bd79:glass,lit?.47:.02,lit?.06:.32);
  k.box(x,y-h*.5,z+.08,w+.29,.13,.39,stone);
  k.close(()=>{
    k.box(x,y,z+.132,.07,h,.066,iron);
    k.box(x,y+h*.135,z+.136,w,.07,.06,iron);
    k.box(x,y+h*.5,z+.05,w+.23,.16,.32,ivory);
  });
}

export function column(k,x,z,y,h,r,c=ivory,steps=12){
  k.box(x,y+h*.04,z,r*2.81,h*.08,r*2.81,c);
  if(h>8)k.solid(x,y,z,r*2.81,h*.08,r*2.81);
  k.round(x,y+h*.08,z,r,h*.78,c,.02,0,steps,.85);
  k.round(x,y+h*.855,z,r*.85,h*.08,c,.03,.02,steps,1.57);
  k.box(x,y+h*.965,z,r*2.76,h*.07,r*2.76,c);
  k.close(()=>{
    for (const [u,w] of [[.08,1.22],[.87,1.09],[.935,1.41]])
      k.round(x,y+h*u,z,r*w,h*.017,rim,.03,.04,steps);
  });
}

export function pediment(k,z,y,w,h,d){
  const a=w/2;
  k.panel([[-a,y,z],[a,y,z],[0,y+h,z]],stone,.06);
  k.panel([[-a,y,z-d],[0,y+h,z-d],[a,y,z-d]],stone);
  for(const sign of [-1,1]){
    k.panel([[sign*a,y,z],[0,y+h,z],[0,y+h,z-d],[sign*a,y,z-d]],grey);
    k.pipe([sign*a,y,z],[0,y+h,z],.38,ivory,.08,0,5);
    k.pipe([sign*(a-1.23),y+.18,z],[0,y+h-.59,z],.11,grey,.02,0,5);
  }
  k.box(0,y,z-d*.5,w+.4,.49,d+.47,rim,.05);
}

export function cap(k,x,y,z,w,d,h,color){
  const p=[[-w,-d],[w,-d],[w,d],[-w,d]].map(([a,b])=>[x+a*.5,y,z+b*.5]);
  for(let i=0;i<4;i++){
    k.panel([p[i],p[(i+1)%4],[x,y+h,z]],color,.04,.23);
    k.pipe(p[i],[x,y+h,z],.081,bronze,.02,.21,4);
  }
  for(let i=0;i<6;i++){
    const t=1-i/6;
    k.solid(x,y+h*i/6,z,w*t,h/6,d*t);
  }
}

// Fixtures are permanent in the collision field. Only the nearby render
// instances change, at metre intervals. No new network or model requests.
import * as T from 'three';
import {COMMON} from '../shaders.js';
import {trailPlaces,sizes} from './park-places.js';
import {parkCraft} from './park-craft.js';

const legends=[
  ['Central Park','EAST DRIVE'],['Central Park','WEST DRIVE'],
  ['Central Park','CENTER DRIVE'],['Fort Tryon','GARDENS'],
  ['The Battery','BIKEWAY'],['Hudson River','GREENWAY'],
  ['East River','GREENWAY'],['Riverside','PARK SOUTH'],
  ['Fort Washington','PARK GREENWAY'],['Harlem River','GREENWAY'],
  ['Hudson River','PARK ESPLANADE'],['East River','ESPLANADE'],
  ['Battery Park City','GREENWAY'],['Riverside','ESPLANADE'],
  ['East Midtown','GREENWAY'],['Central Park','NORTHWEST LOOP'],
];
const water=id=>id>=4&&id<15;

// Painted enamel on both faces. A garden path gets an elm badge, a
// river path a rising sun with waves. All lettering is drawn here.
function plates(){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=1024;
  const pen=canvas.getContext('2d');
  for(const [id,[name,line]] of legends.entries()){
    pen.save();pen.translate(id%4*256,Math.floor(id/4)*256);
    const sea=water(id),gold=sea?'#f3bc69':'#e6c582';
    pen.fillStyle=sea?'#133f57':id===3?'#644137':'#084537';
    pen.fillRect(0,0,256,256);
    pen.strokeStyle=gold;pen.fillStyle=gold;pen.lineWidth=1.65;
    pen.strokeRect(6,8,244,240);
    pen.save();pen.translate(128,61);pen.scale(1,1.706);
    if(sea){
      pen.beginPath();pen.arc(0,0,11,Math.PI,2*Math.PI);pen.fill();
      for(const y of [3,8]){
        pen.beginPath();pen.moveTo(-22,y);
        for(let j=0;j<4;j++)pen.quadraticCurveTo(-16.5+11*j,y+(j%2?3:-3),-11+11*j,y);
        pen.stroke();
      }
    }else{
      for(const [x,y,r] of [[-7,-1,6],[7,-1,6],[0,-6,8],[0,0,6]]){
        pen.beginPath();pen.arc(x,y,r,0,2*Math.PI);pen.fill();
      }
      pen.fillRect(-1.6,0,3.2,13);
      pen.fillRect(-12,12,24,1.5);
    }
    for(const a of [-1,1])pen.fillRect(31*a,.5,64*a,1);
    pen.restore();
    pen.scale(1,1.706);
    pen.textAlign='center';pen.textBaseline='middle';
    pen.fillStyle='#fff9e8';pen.font='bold 31px Georgia, serif';
    pen.fillText(name,128,77,224);
    pen.fillStyle=gold;pen.font='bold 14px Arial, sans-serif';
    pen.fillText(line.split('').join(' '),128,113,212);
    pen.restore();
  }
  const tex=new T.CanvasTexture(canvas);
  tex.anisotropy=2;
  return tex;
}

function finish(env){
  return new T.ShaderMaterial({
    uniforms:{...env,uPlates:{value:plates()}},
    vertexShader:`
      attribute vec4 aInk;
      uniform float uTime;
      varying vec3 world, n, dye, local;
      varying vec4 finish;
      void main(){
        vec3 p=position;
        float kind=floor(aInk.a*255.+.5);
        float slot=instanceColor.r;
        if(kind==7.)p.z+=.13*sin(2.55*uTime+instanceColor.g*48.+p.x*5.9)*
            smoothstep(.05,.5,3.59-p.y);
        vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);
        world=w.xyz;local=position;
        n=mat3(modelMatrix*instanceMatrix)*normal;
        dye=aInk.rgb;
        vec2 cell=vec2(mod(slot,4.),3.-floor(slot*.25));
        finish=vec4(kind,instanceColor.g,(cell+uv)*.25);
        if(kind==2.&&instanceColor.b<.5){
          float a=step(.57,instanceColor.g);
          dye=mix(dye,vec3(.127,.347,.236)*(.64+.55*dye.r),a);
        }
        if(kind==1.&&instanceColor.b>.5&&dye.b>dye.r)dye*=vec3(.77,.97,1.19);
        gl_Position=projectionMatrix*(viewMatrix*w);
      }
    `,
    fragmentShader:COMMON+`
      uniform sampler2D uPlates;
      uniform float uAutumn;
      varying vec3 world, n, dye, local;
      varying vec4 finish;
      void main(){
        float dist=length(world-cameraPosition);
        vec3 N=normalize(n),base=dye;
        float kind=floor(finish.x+.5),variant=finish.y;
        float nightGlow=.0;
        if(kind==6.){
          base=texture2D(uPlates,finish.zw).rgb;
          nightGlow=.49;
        }else if(kind==2.){
          vec2 cut=vec2(local.x*4.2,(local.y+local.z)*94.);
          base*=.85+.17*variant+.18*vnoise(cut);
        }else if(kind==3.){
          vec3 bloom=mix(vec3(.955,.215,.418),vec3(.979,.892,.755),variant);
          base=mix(bloom*(.57+.7*dye.g),dye,uAutumn);
          base=mix(base,vec3(.914,.122,.11),uSnow);
        }else if(kind==4.){
          base*=mix(vec3(1.),vec3(1.48,.91,.66),uAutumn);
        }else if(kind==5.)nightGlow=1.37;
        vec3 illumination=lambert(N,world);
        float snow=snowOn(N,world,.748);
        vec3 col=mix(base,snowColour(world,dist),snow)*illumination;
        if(kind==1.){
          vec3 V=normalize(cameraPosition-world);
          float glint=pow(max(0.,dot(N,normalize(V+uSunDir))),27.);
          col+=(1.-snow)*glint*.25*uSunCol;
        }
        col*=.80+.20*smoothstep(.01,.65,world.y);
        col+=uNight*(nightGlow+.058)*base;
        gl_FragColor=vec4(applyFog(col,dist),1.);
      }
    `,
  });
}

// Soft contact under the shoes remains at night and between updates of
// the coarse directional shadow map. It never writes depth or collisions.
function footings(){
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=2.*uv-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 p;
      void main(){
        float d=dot(p,p);
        gl_FragColor=vec4(.052,.062,.073,.37*(1.-smoothstep(.074,.993,d)));
      }
    `,
  });
}

export function parkTrail({scene,city,player,env}){
  if(!city.island)return ()=>{};
  const places=trailPlaces(city,player.colliders),bins=new Map(),sets=new Map();
  const cell=x=>Math.floor(x/96);
  for(const p of places){
    const key=cell(p.x)*4096+cell(p.z);
    if(!bins.has(key))bins.set(key,[]);
    bins.get(key).push(p);
  }
  const matrix=new T.Matrix4(),shade=new T.Color(),scale=new T.Vector3();
  const group=new T.Group();
  group.name='Gardens and greenways';
  scene.add(group);
  let lastX=Infinity,lastZ=Infinity,material,ambient;
  function add(kind){
    let m=sets.get(kind);
    if(m&&m.count<m.instanceMatrix.count)return m;
    const shadow=kind==='shadow';
    const geo=m?.geometry||(shadow?new T.PlaneGeometry().rotateX(-Math.PI*.5):parkCraft(kind));
    const mesh=new T.InstancedMesh(geo,shadow?(ambient??=footings()):(material??=finish(env)),
      m?m.count*2:shadow?128:32);
    mesh.name='Park • '+kind;
    mesh.count=m?.count||0;
    mesh.frustumCulled=false;
    if(!shadow)mesh.layers.enable(1);
    if(m){
      mesh.instanceMatrix.array.set(m.instanceMatrix.array);
      if(!shadow){
        mesh.setColorAt(0,shade);
        mesh.instanceColor.array.set(m.instanceColor.array);
      }
      group.remove(m);m.dispose();
    }
    group.add(mesh);sets.set(kind,mesh);
    return mesh;
  }
  function refresh(eye){
    if(eye.y>155){group.visible=false;return;}
    if(group.visible&&(lastX-eye.x)**2+(lastZ-eye.z)**2<8**2)return;
    group.visible=true;lastX=eye.x;lastZ=eye.z;
    for(const m of sets.values())m.count=0;
    const endX=cell(eye.x+205),endZ=cell(eye.z+205);
    for(let a=cell(eye.x-205);a<=endX;a++)for(let b=cell(eye.z-205);b<=endZ;b++){
      const nearby=bins.get(a*4096+b);
      if(!nearby)continue;
      for(const {kind,id,x,z,yaw,tone} of nearby){
        const d=(eye.x-x)**2+(eye.z-z)**2;
        if(d>(kind==='shelter'?205:kind==='urn'?82:136)**2)continue;
        const mesh=add(kind),k=mesh.count++;
        matrix.makeRotationY(yaw);matrix.setPosition(x,0,z);
        mesh.setMatrixAt(k,matrix);
        mesh.setColorAt(k,shade.setRGB(id,tone,water(id)?1:0));
        if(d>82*82)continue;
        const [w,depth]=sizes[kind],ao=add('shadow');
        matrix.scale(scale.set(w*1.31+.44,1,depth*1.27+.63));
        matrix.setPosition(x,.013,z);
        ao.setMatrixAt(ao.count++,matrix);
      }
    }
    for(const m of sets.values()){
      m.visible=m.count>0;
      if(m.visible){
        m.instanceMatrix.needsUpdate=true;
        if(m.instanceColor)m.instanceColor.needsUpdate=true;
      }
    }
  }
  // A zero-count batch lets the renderer prepare the actual material
  // variant. No instances are placed until refresh reaches the river.
  refresh.anticipate=prepare=>{
    for(const kind of ['quay','shadow']){
      const m=sets.get(kind)||add(kind);
      if(!m.count){
        m.visible=false;
        if(kind!=='shadow'&&!m.instanceColor)m.setColorAt(0,shade);
      }
      prepare(m);
    }
  };
  return refresh;
}

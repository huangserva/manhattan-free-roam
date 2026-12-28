import * as THREE from 'three';
import {COMMON,env} from '../../shaders.js';
import {Colliders} from '../../collide.js';
import {unpack,outsideBlocks} from './blocks.js';
import atlasURL from './harbor.webp?url';
import bankURL from './banks.bin?url';

// Much cheaper than applying the close-up facade shader to the opposite
// shore. Each tile shares a five-sided indexed unit box. The footprint,
// bearing and height are in map metres. Draw only tiles in the frustum.
function buildBanks({count,sets}){
  const group=new THREE.Group();
  group.name='Harbor • opposite shores';
  const mat=new THREE.ShaderMaterial({
    name:'Brick, glass and flat roofs across the water',uniforms:{...env},
    vertexShader:`
      attribute vec4 rect,roof;
      varying vec3 wp;
      varying vec3 wn;
      varying vec4 info;
      void main(){
        mat2 turn=mat2(roof.x,roof.y,-roof.y,roof.x);
        vec2 plan=position.xz*rect.zw;
        float range=distance(cameraPosition.xz,rect.xy);
        float span=mix(3300.,7100.,smoothstep(10.,320.,cameraPosition.y));
        float visible=1.-smoothstep(span*.76,span,range);
        wp.xz=rect.xy+turn*plan;
        wp.y=(position.y+.5)*roof.z*visible-.09;
        wn.xz=turn*normal.xz;
        wn.y=normal.y;
        info=vec4(dot(plan,vec2(normal.z,-normal.x)),wp.y,roof.z,roof.w);
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:COMMON+`
      varying vec3 wp;
      varying vec3 wn;
      varying vec4 info;
      void main(){
        float roof=step(.5,wn.y),lux=max(0.,dot(wn,uSunDir));
        float dist=distance(wp,cameraPosition);
        float high=smoothstep(29.,98.,info.z);
        float age=info.w;
        vec3 brick=mix(vec3(.27,.211,.18),vec3(.69,.63,.53),age);
        vec3 steel=mix(vec3(.143,.202,.245),vec3(.56,.6,.61),fract(age*7.));
        vec3 tint=mix(brick,steel,high);
        vec3 felt=mix(vec3(.185,.17,.157),vec3(.522,.495,.452),fract(age*4.7));
        tint=mix(tint,mix(felt,vec3(.82,.862,.92),uSnow),roof);
        vec2 coord=info.xy/vec2(3.6,3.35);
        vec2 win=abs(fract(coord)-.5);
        float wide=max(fwidth(coord.x),fwidth(coord.y));
        vec2 opening=1.-smoothstep(vec2(.16),vec2(.31,.34),win);
        float grid=mix(opening.x*opening.y,.217,smoothstep(.41,.98,wide))*(1.-roof);
        vec3 lighting=mix(uGndCol,uSkyCol,.5+.5*roof)*.65+uSunCol*lux*.79;
        vec3 col=tint*lighting*(1.-grid*.56)*(.66+.34*smoothstep(0.,21.,wp.y));
        if(uNight>.0){
          float office=hash21(vec2(floor(info.y/3.35),floor(age*55.)));
          float light=smoothstep(.55,.73,hash21(floor(coord)+age*12.)*.74+office*.29);
          light=mix(light,.208+.19*age,smoothstep(.52,1.4,wide));
          vec3 glow=mix(vec3(1.,.72,.415),vec3(.76,.888,1.),step(.68,age));
          col+=glow*grid*light*uNight*(.56+.42*high);
        }
        gl_FragColor=vec4(applyFog(col,dist),1.);
      }`
  });
  const unit=new THREE.BoxGeometry();
  const indices=unit.index.array;
  // All except the underside (fourth face of BoxGeometry).
  const idx=new THREE.BufferAttribute(new Uint16Array([...indices.subarray(0,18),...indices.subarray(24)]),1);
  for(const tile of sets){
    const geo=new THREE.InstancedBufferGeometry();
    geo.setIndex(idx);
    geo.setAttribute('position',unit.attributes.position);
    geo.setAttribute('normal',unit.attributes.normal);
    geo.setAttribute('rect',new THREE.InstancedBufferAttribute(tile.rect,4));
    geo.setAttribute('roof',new THREE.InstancedBufferAttribute(tile.roof,4));
    geo.instanceCount=tile.rect.length/4;
    geo.boundingBox=new THREE.Box3(new THREE.Vector3(tile.x,-1,tile.z),new THREE.Vector3(tile.X,tile.height,tile.Z));
    geo.boundingSphere=geo.boundingBox.getBoundingSphere(new THREE.Sphere());
    const mesh=new THREE.Mesh(geo,mat);
    mesh.matrixAutoUpdate=false;
    group.add(mesh);
  }
  group.userData.shells=count;
  return group;
}

// Load in parallel for a flight. A ground-level visit in the interior
// needs neither the two data files nor the GPU render target. Crossing
// the coast band or rising above a shop will request them just once.
export function addHorizon(scene,city,fly){
  const stats={state:'idle',shells:0};
  const shore=city.island.shore;
  const anchor=new THREE.Vector3(Infinity,0,0);
  const api={stats,preload,update,attach};
  let districts,field,pending,stage=0,riverside=false;
  function attach(colliders,banks){
    // Keep visual background objects out of door, mission and photo IDs.
    const solids=new Colliders(banks);
    colliders.offshore={
      hit(x,z,y0,y1,r){
        return solids.hit(x,z,y0,y1,r)||!!field?.hit(x,z,y0,y1,r);
      },
      floor(x,z,y,step){
        return Math.max(solids.floor(x,z,y,step),field?.top(x,z,0,y+step)||0);
      }
    };
  }
  function preload(){
    if(pending)return pending;
    stats.state='pending';
    return pending=Promise.all([new THREE.TextureLoader().loadAsync(atlasURL),
      fetch(bankURL).then(async res=>{
        if(!res.ok)throw Error('HTTP '+res.status);
        return unpack(await res.arrayBuffer());
      })]).then(([atlas,records])=>{
      if(atlas.image.width!==2048||atlas.image.height!==4096)throw Error('Bad harbor map');
      atlas.flipY=false;
      atlas.name='Manhattan • height, street lamps, shoreline';
      atlas.colorSpace=THREE.NoColorSpace;
      districts=buildBanks(records);
      field=outsideBlocks(records);
      env.uHarbor.value=atlas;
      districts.visible=false;
      scene.add(districts);
      Object.assign(stats,{state:'ready',shells:records.count,tiles:records.sets.length});
      return true;
    }).catch(err=>{
      stats.state='fallback';
      console.warn('Distant shore unavailable. Using the base skyline.',err);
      return false;
    });
  }
  function update(p,dt){
    if(p.distanceToSquared(anchor)>30**2){
      anchor.copy(p);
      let d=Infinity;
      for(let i=0;i<shore.length;i+=2)d=Math.min(d,(shore[i]-p.x)**2+(shore[i+1]-p.z)**2);
      riverside=d<330**2;
    }
    if(!districts){
      if(!pending&&(p.y>16||riverside))preload();
      return;
    }
    stage=Math.min(1,stage+dt*1.65);
    env.uChart.value=stage;
    districts.visible=true;
    const reach=3300+3800*THREE.MathUtils.smoothstep(p.y,10,320);
    for(const mesh of districts.children){
      const {center,radius}=mesh.geometry.boundingSphere;
      mesh.visible=(p.x-center.x)**2+(p.z-center.z)**2<(radius+reach)**2;
    }
  }
  if(fly)preload();
  return api;
}

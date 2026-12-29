import * as THREE from 'three';
import {COMMON,env} from '../../shaders.js';
import {atlas} from './optics.js';
import {assetBytes} from '../../asset-bytes.js';
import {Colliders} from '../../collide.js';
import {SolidField} from '../../contacts.js';
import {unpack,outsideStages} from './blocks.js';
import atlasURL from './harbor.webp?url';
import bankURL from './banks.bin?url';
import quayURL from './quays.bin?url';
import {shorePlans} from './quay-plans.js';
import {quayStages} from './quays.js';
import {inSlices,harborRequest} from './stream.js';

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
      varying vec4 slab;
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
        slab=vec4(plan,rect.zw);
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:COMMON+atlas+`
      varying vec3 wp;
      varying vec3 wn;
      varying vec4 info;
      varying vec4 slab;
      void main(){
        float roof=step(.5,wn.y),lux=max(0.,dot(wn,uSunDir));
        float dist=distance(wp,cameraPosition);
        float high=smoothstep(29.,98.,info.z);
        float age=info.w;
        vec3 brick=mix(vec3(.321,.213,.176),vec3(.761,.689,.571),age);
        vec3 steel=mix(vec3(.143,.202,.245),vec3(.56,.6,.61),fract(age*7.));
        vec3 tint=mix(brick,steel,high);
        vec3 felt=mix(vec3(.235,.223,.215),vec3(.637,.613,.561),fract(age*4.7));
        vec2 rim=slab.zw*.5-abs(slab.xy);
        float margin=min(rim.x,rim.y),edge=smoothstep(.27,.64+fwidth(margin),margin);
        vec2 axis=(slab.xy+slab.zw*.5)/max(slab.zw,vec2(1.));
        vec2 box=abs(axis-vec2(.29+.4*fract(age*35.),.41+.22*age));
        float up=(1.-smoothstep(.113,.18,box.x))*(1.-smoothstep(.124,.28,box.y));
        float metal=step(26.,slab.z+slab.w);
        felt*=.74+.18*edge+.17*up*metal;
        felt=mix(felt,vec3(.686,.664,.61),.53*(1.-edge));
        tint=mix(tint,mix(felt,vec3(.82,.862,.92),uSnow),roof);
        vec2 coord=info.xy/vec2(2.86+age*1.4,3.12+age*.56);
        vec2 win=abs(fract(coord)-.5);
        float wide=max(fwidth(coord.x),fwidth(coord.y));
        vec2 opening=1.-smoothstep(vec2(.16),vec2(.31,.34),win);
        float grid=mix(opening.x*opening.y,.217,smoothstep(.41,.98,wide))*(1.-roof);
        vec2 uv=chartUV(wp.xz+wn.xz*6.);
        vec3 nearBlock=textureLod(uHarbor,uv,1.67).rgb;
        float hood=heightAt(nearBlock.r);
        float ao=1.-.27*smoothstep(wp.y*.58,wp.y+16.,hood);
        float facade=1.-smoothstep(.1,.72+fwidth(wp.y),abs(wp.y-info.z));
        float warm=fract(age*11.);
        vec3 lighting=mix(uGndCol,uSkyCol,.5+.5*roof)*(.91+.109*warm)+uSunCol*lux*.87;
        vec3 col=tint*lighting*(1.-grid*.537)*(.717+.283*smoothstep(0.,16.,wp.y))*ao;
        col+=facade*(1.-roof)*mix(vec3(.108,.083,.059),vec3(.007),uNight);
        col+=mix(vec3(.041,.053,.071),vec3(.019,.031,.052),uNight)*(.4+.6*roof);
        col+=vec3(.037,.041,.028)*smoothstep(.672,.889,nearBlock.b)*(1.-uNight);
        if(uNight>.0){
          float office=hash21(vec2(floor(info.y/3.35),floor(age*55.)));
          float light=smoothstep(.55,.73,hash21(floor(coord)+age*12.)*.74+office*.29);
          light=mix(light,.208+.19*age,smoothstep(.52,1.4,wide));
          vec3 glow=mix(vec3(1.,.72,.415),vec3(.76,.888,1.),step(.68,age));
          float lamps=nearBlock.g*(.63+.41*warm);
          col+=glow*grid*light*uNight*(.92+.29*high);
          col+=uNight*vec3(.86,.471,.191)*(.025+lamps*.34)*(.41+exp(-max(.0,wp.y)*.127));
          col+=uNight*glow*facade*(1.-roof)*.027;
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

// The base plots stay solid until the coast and its replacement collision
// field are both ready. A flight fetches immediately. Inland riders wait
// until they're near a bank, or above the shop roofs.
export function addHorizon(scene,city,fly){
  const stats={state:'idle',shells:0,coast:'base'};
  const shore=city.island.shore;
  const anchor=new THREE.Vector3(Infinity,0,0);
  const api={stats,preload,update,attach};
  let districts,field,solids,coarse,posts,stage=0,riverside=false;
  let bind,remaining,running=false;
  const context=new Promise(resolve=>{bind=resolve;});
  const request=harborRequest(load);
  const work=iter=>inSlices(iter,()=>running);

  function attach(colliders,banks,baseMesh,trees,scale){
    solids=new Colliders(banks);
    scene.add(coarse=baseMesh());
    bind({trees,scale});
    colliders.offshore={
      hit(x,z,y0,y1,r){
        return solids.hit(x,z,y0,y1,r)||!!field?.hit(x,z,y0,y1,r)||
          !!(y0<10&&posts?.hit(x,z,y0,y1,r));
      },
      floor(x,z,y,step){
        return Math.max(solids.floor(x,z,y,step),field?.top(x,z,0,y+step)||0);
      }
    };
  }
  function* furniture(plan,trees){
    const local=new SolidField();
    for(let j=0;j<plan.lights.length;j+=2)
      local.post('quay lamp',plan.lights[j]*.25,0,plan.lights[j+1]*.25,.13,3.35);
    if(trees.impostors)for(let j=0;j<plan.trees.length;j+=2){
      if(!(j%2048))yield;
      const r=(((j>>1)*3149+71)%6653)/6653;
      local.post('quay tree',plan.trees[j]*.5,0,plan.trees[j+1]*.5,.19,5.4+4.2*r);
    }
    return local;
  }
  const binary=url=>assetBytes(url,45000);
  async function load(){
    if(!districts)stats.state='pending';
    let texture;
    try{
      const [atlas,data,detail]=await Promise.all([
        remaining?env.uHarbor.value:new THREE.TextureLoader().loadAsync(atlasURL),
        remaining||binary(bankURL),binary(quayURL).catch(()=>null)
      ]);
      texture=atlas;
      if(atlas.image.width!==2048||atlas.image.height!==4096)throw Error('Bad harbor map');
      atlas.flipY=false;
      atlas.name='Manhattan • height, street lamps, shoreline';
      atlas.colorSpace=THREE.NoColorSpace;
      let plan,buildings,local,land;
      if(detail){
        try{
          const {trees,scale}=await context;
          plan=shorePlans(detail,city.island.banks,new DataView(data).getUint32(4,true));
          buildings=await work(quayStages(plan,trees.impostors,scale));
          local=await work(furniture(plan,trees));
          land=new Colliders([...plan.bodies,...plan.piers]);
        }catch(err){plan=null;console.warn('Keeping the original shore.',err);}
      }
      if(districts&&!plan)return false;
      const records=unpack(data,plan?.retire);
      const nextField=await work(outsideStages(records));
      const farther=buildBanks(records);
      // No yields between visibility and collision changes.
      if(plan){
        solids=land;
        posts=local;
        city.island.quay={bodies:plan.bodies,lights:plan.lights};
        scene.add(buildings);
        scene.remove(coarse);
        coarse.geometry.dispose();
        coarse.material.dispose();
        coarse=null;
        stats.coast='detailed';
        stats.waterfront=plan.stats;
        api.mirror?.dispose();
        api.mirror=null;
      }
      if(districts){
        scene.remove(districts);
        for(const mesh of districts.children)mesh.geometry.dispose();
        districts.children[0]?.material.dispose();
      }
      remaining=plan?null:data;
      districts=farther;
      field=nextField;
      env.uHarbor.value=atlas;
      districts.visible=false;
      scene.add(districts);
      Object.assign(stats,{state:'ready',shells:records.source,boxes:records.count,tiles:records.sets.length});
      return !!plan;
    }catch(err){
      if(texture!==env.uHarbor.value)texture?.dispose();
      if(!districts)stats.state='fallback';
      console.warn('Distant shore unavailable. Using the base skyline.',err);
      return false;
    }
  }
  function preload(){
    return request.request();
  }
  function update(p,dt){
    running=true;
    if(p.distanceToSquared(anchor)>30**2){
      anchor.copy(p);
      let d=Infinity;
      for(let i=0;i<shore.length;i+=2)d=Math.min(d,(shore[i]-p.x)**2+(shore[i+1]-p.z)**2);
      riverside=d<330**2;
    }
    if((p.y>16||riverside)&&request.due())preload();
    if(!districts)return;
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

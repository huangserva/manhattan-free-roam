// The plaza, the delivery roof and West 50th stream into the existing city.
import { east, north } from './sites.js';
import { Vector3, MathUtils } from 'three';
import {env} from '../shaders.js';
import {winterView} from './view.js';
import {frontagePlan} from './frontage-plan.js';

const entrance = new Vector3(510.7, 1.7, -213.2);
const plant = new Vector3(659, 192, -294);
function loadFronts(facades) {
  return import('./promenade.js').then(({promenade})=>{
    if(facades.length!==4)throw Error('Channel Gardens frontages have moved');
    return promenade(facades);
  });
}
// On a direct Christmas landing, prepare the stationary storefronts in parallel
// with the original tree/vehicle loading phase. Never block boot on this step.
export function stageWindows(facades){
  const query=new URLSearchParams(location.search);
  if(query.get('start')!=='xmas' || query.get('detail')==='0')return null;
  const stage={};
  stage.ready=loadFronts(facades).then(mesh=>stage.mesh=mesh).catch(error=>{stage.error=error;});
  return stage;
}
export function districtStudy({scene, city, xmas, camera, player, peds, originalObstacles, facades, stage, faces, renderer, cars, traffic, loose,people,planOnly=false}) {
  let enabled = new URLSearchParams(location.search).get('detail') !== '0';
  const street = {on:false}, roof = {on:false};
  const reservations=planOnly?frontagePlan(faces):null;
  const avenue={on:false,faces};
  scene.userData.winterView=winterView(xmas.scenery,avenue);
  let stack, originalMaterial, localMaterial;
  function setAvenue(on){
    for(const f of faces){
      // A shared internal wall may also be the taller volume's exterior
      // above a setback. Remove only its ground-floor strip and keep the
      // upstairs UVs exactly on the original storeys.
      const {position,aUv}=f.geometry.attributes;
      const join=f.site==='partition',base=on?(join?4.4:f.top):0;
      position.setY(f.start,base);position.setY(f.start+1,base);
      position.addUpdateRange(f.start*3,6);position.needsUpdate=true;
      if(join){
        aUv.setY(f.start,base);aUv.setY(f.start+1,base);
        aUv.addUpdateRange(f.start*aUv.itemSize,2*aUv.itemSize);aUv.needsUpdate=true;
      }
    }
    avenue.mesh.visible=avenue.on=on;
    player.colliders.visitors=player.visitors=on?avenue.mesh.userData.visitors:null;
  }
  const getAvenue=()=>avenue.job||=import('./avenue.js').then(async m=>{
    const district=await m.avenue({city,faces,xmas,player,cars,traffic,loose,renderer,peds,scene,people,reservations});
    district.visible=false;avenue.mesh=district;scene.add(district);update(camera.position);
  }).catch(err=>{avenue.error=String(err);console.error('West 50th Street',err);});
  function install(mesh){
    if(!mesh) throw stage?.error || Error('No plaza geometry');
    mesh.userData.stock(xmas.props);
    mesh.visible=false;
    street.obstacles=originalObstacles.concat(mesh.userData.obstacles);
    scene.add(mesh);
    street.mesh=mesh;
    mesh.userData.contacts(player.colliders.contacts);
  }
  function fallback(e){
    street.error=String(e);console.warn('Using standard plaza',e);
  }
  if(stage?.mesh){
    street.job=stage.ready;
    try {install(stage.mesh);} catch(e){fallback(e);}
  }
  const getStreet=()=>street.job ||= (stage?.ready || loadFronts(facades))
    .then(mesh=>{install(mesh);update(camera.position);}).catch(fallback);
  const getRoof = () => roof.job ||= import('./deck.js').then(async ({deck}) => {
    roof.mesh = await deck();
    roof.mesh.visible = false;
    scene.add(roof.mesh);
    roof.mesh.userData.contacts(player.colliders.contacts);
    update(camera.position);
  }).catch(e => {roof.error=String(e);console.warn('Using standard roof',e);});
  function setFront(on){
    for(const f of facades) {
      for(const attr of [f.geometry.attributes.position,f.geometry.attributes.aUv]) {
        attr.setY(f.start, on?4.26:0);
        attr.setY(f.start+1, on?4.26:0);
        attr.addUpdateRange(f.start*attr.itemSize, 2*attr.itemSize);
        attr.needsUpdate=true;
      }
    }
    for(const drift of xmas.drifts) drift.visible=!on;
    player.walkFurniture=null;
    peds.setObstacles(on?street.obstacles:originalObstacles);
    street.mesh.visible=street.on=on;
  }
  function update(eye) {
    const e=east(eye.x,eye.z),n=north(eye.x,eye.z);
    const distance=Math.hypot(Math.max(0,-191-e,e-86),n-41,eye.y);
    // Start early enough for a fast rider or a car, while keeping a distant
    // trip in the Village independent of the plaza's roof and interiors.
    if(enabled && distance<(reservations?420:215)&&!avenue.job)getAvenue();
    const show=!!(enabled&&avenue.mesh&&distance<(avenue.on?164:145));
    if(show!==avenue.on)setAvenue(show);
    env.uDistrict.value=show ? 1-MathUtils.smoothstep(distance,69,132) : 0;
    if(show)avenue.mesh.userData.step(eye);
    const ds=eye.distanceTo(entrance), dr=eye.distanceTo(plant);
    if(enabled && ds<165 && !street.job) getStreet();
    if(enabled && dr<170 && !roof.job) getRoof();
    const nearStreet=!!(enabled && street.mesh && ds<(street.on?128:112));
    const nearRoof=!!(enabled && roof.mesh && dr<(roof.on?128:112));
    scene.userData.contactShade=enabled?Math.max(
      (city.island?.grid ? .89*(1-MathUtils.smoothstep(8,31,eye.y)) : 0),
      (show?1-MathUtils.smoothstep(distance,36,77):0),
      (nearStreet?1-MathUtils.smoothstep(ds,45,95):0),
      (nearRoof?1-MathUtils.smoothstep(dr,45,90):0)):0;
    if(nearStreet!==street.on) setFront(nearStreet);
    if(nearRoof!==roof.on) roof.mesh.visible=roof.on=nearRoof;
    if(street.on){
      street.mesh.userData.detail(ds,eye);
      street.mesh.userData.shadows(player,peds);
    }
    if(roof.on) roof.mesh.userData.detail(dr);
    // The mission can rotate to another roof in another round. Address a physical
    // location, not the slot in the list. The remote marker retains its full reach.
    let targetBody=null;
    for(const t of xmas.gifts.targets){
      if(!t.group.visible || t.unscaledLevel===undefined) continue;
      const here=Math.abs(t.x-644.26)<.4 && Math.abs(t.z+298.29)<.4 && Math.abs(t.top-190)<.25;
      if(!here)continue;
      if(nearRoof) targetBody=t.body;
      const fade=nearRoof ? MathUtils.smoothstep(eye.distanceTo(t.group.position),23,89) : 1;
      const u=t.live ? fade : .33+.67*fade;
      t.light.material.uniforms.uSoftBase.value=1-u;
      t.light.material.uniforms.uLevel.value=t.unscaledLevel*(.155+.845*u);
      t.glow.material.uniforms.uPower.value=t.unscaledFlare*(.275+.725*u);
    }
    if(targetBody!==stack){
      if(stack) stack.material=originalMaterial;
      stack=targetBody;
      if(stack){
        originalMaterial=stack.material;
        localMaterial ||= roof.mesh.userData.stackMaterial(originalMaterial);
        stack.material=localMaterial;
      }
    }
  }
  return {
    update, street, roof, facades, avenue,
    get shops(){return avenue.mesh?.userData.sites||reservations?.rows||[];},
    mirror(cam){if(avenue.on)avenue.mesh.userData.reflect(cam);},
    prepare: () => Promise.all([getStreet(),getRoof(),getAvenue()]),
    setEnabled(v){enabled=!!v;update(camera.position);},
    get enabled(){return enabled;}
  };
}

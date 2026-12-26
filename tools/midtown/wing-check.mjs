import assert from 'node:assert/strict';
import city from '../../public/city.json' with {type:'json'};
import * as THREE from 'three';
import {Colliders} from '../../src/collide.js';
globalThis.location={search:'?lang=zh'};
const {roofSupports}=await import('../../src/midtown/blocks-support.js');
const hulls = new Colliders(city.buildings);
const scene = new THREE.Scene();
const original=city.buildings.filter(b=>city.landmarks[b.lm]?.id==='rockefeller30');
const signature=JSON.stringify(original);
const support=roofSupports(scene,hulls,city);
const wing=support.wing;
assert(wing);
wing.visible=true;
wing.updateMatrixWorld(true);
const ray=new THREE.Raycaster(), origin=new THREE.Vector3(), down=new THREE.Vector3(0,-1,0);
let points=0, changedHeight=0, outside=0;
for(let ix=2840;ix<=3300;ix++)for(let iz=-3532;iz<=-3005;iz++){
  const x=ix/10,z=iz/10;
  ray.set(origin.set(x,78,z),down);
  const hit=ray.intersectObject(wing,false);
  if(!hit.length)continue;
  points++;
  if(Math.abs(hit[0].point.y-70)>.02)changedHeight++;
  if(!hulls.hitPoint(x,z,.25,1.75)||!hulls.hitPoint(x,z,69.8,69.9)){outside++;console.log({x,z,below:hulls.hitPoint(x,z,.25,1.75),top:hulls.hitPoint(x,z,69,69.9)});}
}
const x=303.618896654,z=-332.64787;
ray.set(origin.set(x,78,z),down);
const roof=ray.intersectObject(wing,false)[0]?.point.y;
const below=hulls.hitPoint(x,z,69,69.9),above=hulls.hitPoint(x,z,70,70.1);
const side=new THREE.Vector3(282,68,-321);
ray.set(side,new THREE.Vector3(x,68,z).sub(side).normalize());
const distance=ray.intersectObject(wing,false)[0]?.distance;
console.log({points,changedHeight,outside,roof,below,above,distance});
assert(!hulls.hitPoint(side.x,side.z,68,69)&&distance>0&&distance<24);
assert(points>100000&&changedHeight===0&&outside===0);
assert(Math.abs(roof-70)<.02&&below&&!above);
assert.equal(JSON.stringify(original),signature);

import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,MeshBasicMaterial,Vector3,Matrix4,Box3} from 'three';
import {buildCycle} from '../../src/cycle/bicycle.js';
import {RADIUS,AXLE} from '../../src/cycle/motion.js';
import {stops} from '../../src/cycle/delivery-stops.js';

const press={wrapper:()=>new MeshBasicMaterial({vertexColors:true})};
const pose={height:0,roll:0,frontRoll:0,phase:0,impact:0,slope:0,lean:0,distance:0,brake:false,speed:0};
const p={pos:new Vector3(0,1.7,0),yaw:0};
test('The morning kit swaps the parcel, counts only copies still carried and can be mounted again',()=>{
  const scene=new Scene(),rig=buildCycle(scene);
  const gift=rig.bank.getObjectByName('Winter parcel');
  assert(gift.visible);assert(!rig.root.getObjectByName('Perry Street • route clip'));
  const rack=rig.issuePapers(press);
  assert.deepEqual(stops.map(o=>[o.number,o.side]),[[38,1],[53,-1],[83,-1]]);
  const count=()=>rack.rolls.filter(r=>r.visible).length;
  for(let n=0;n<3;n++){
    rack.set(n,false);assert.equal(count(),3-n);assert.equal(rack.row.value,n);
    assert(!gift.visible&&rack.group.visible&&rack.part.visible);
    rack.set(n,true);assert.equal(count(),2-n);
    rack.set(n,false);assert.equal(count(),3-n); // blocked pass, returns to same address
    rack.set(n+1,false);assert.equal(count(),2-n);assert.equal(rack.row.value,n+1);
  }
  rack.stow();assert(gift.visible&&!rack.group.visible&&!rack.part.visible);
  for(let j=0;j<5;j++)assert.equal(rig.issuePapers(press),rack);
  rack.set(0,false);assert.equal(count(),3);rack.stow();
  assert.equal(buildCycle(scene,null,null,true).issuePapers(press),undefined);
});
test('Ticket stays on the moving stem. The tray clears the rear tyre and the gauge is readable under steering',()=>{
  const rig=buildCycle(new Scene()),rack=rig.issuePapers(press);
  rack.set(0,false);
  const ticket=rig.stem.getObjectByName('Perry Street • delivery ticket');
  const inverse=new Matrix4(),point=new Vector3(),rect=new Box3();
  for(const wet of [0,1])for(const steer of [-.43,0,.43]){
    rig.pose({...pose,steer,lean:steer*.35,brake:!!wet},p,wet);
    rig.root.updateMatrixWorld(true);
    assert.equal(rig.front.material.uniforms.wet.value,wet);
    inverse.copy(rig.stem.matrixWorld).invert();
    point.setFromMatrixPosition(ticket.matrixWorld).applyMatrix4(inverse);
    assert.ok(point.x-.101*.5>.051&&point.x+.101*.5<.173);
    inverse.copy(rig.bank.matrixWorld).invert();
    let low=Infinity;
    rack.group.traverse(o=>{
      if(!o.isMesh)return;
      const a=o.geometry.attributes.position;
      for(let i=0;i<a.count;i++){
        point.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).applyMatrix4(inverse);
        rect.expandByPoint(point);low=Math.min(low,Math.hypot(point.y-RADIUS,point.z-AXLE)-RADIUS);
      }
    });
    assert(low>.041);assert(rect.max.z<AXLE+.16);assert(rect.max.x<.21&&rect.min.x>-.21);
  }
  for(let i=0;i<3;i++)for(let j=i+1;j<3;j++){
    assert(rack.rolls[i].position.distanceTo(rack.rolls[j].position)>.096);
    assert.equal(rack.rolls[i].material,rack.rolls[j].material);
    assert.equal(rack.rolls[i].geometry,rack.rolls[j].geometry);
  }
});

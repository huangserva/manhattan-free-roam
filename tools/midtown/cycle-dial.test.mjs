import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildCycle} from '../../src/cycle/bicycle.js';

test('Handlebar speedometer follows the fork, wheel speed and ten-metre counter', () => {
  const scene=new T.Scene(), bike=buildCycle(scene), {meter}=bike;
  const player={pos:new T.Vector3(-1842.85,1.7,2359.45),yaw:1.3811};
  const state={height:0,roll:0,frontRoll:0,phase:0,impact:0,slope:0,lean:0};
  assert.equal(meter.base.parent,bike.stem);
  assert.equal(meter.needle.parent,meter.base);
  assert.equal(meter.face.parent,meter.base);
  assert.equal(meter.glass.parent,meter.base);
  const toLocal=new T.Matrix4();
  for(const [speed,distance,steer,wet] of [[0,0,0,0],[2.7,9.99,.22,0],
    [11.8,10,-.56,1],[17.6,418.5,.43,0],[0,422,0,1],[-1.84,1234,0,0]]){
    bike.pose({...state,speed,steer,distance,brake:!speed},player,wet);
    scene.updateMatrixWorld(true);
    toLocal.copy(bike.stem.matrixWorld).invert().multiply(meter.base.matrixWorld);
    assert.ok(toLocal.equals(meter.base.matrix)||
      toLocal.elements.every((v,i)=>Math.abs(v-meter.base.matrix.elements[i])<1e-9));
    const angle=meter.needle.rotation.z;
    const kmh=35*(1-T.MathUtils.radToDeg(angle)/120);
    assert.ok(Math.abs(kmh-3.6*Math.abs(speed))<1e-8);
    assert.equal(meter.face.material.uniforms.angle.value,angle);
    assert.equal(meter.face.material.uniforms.trip.value,Math.floor(distance/10));
    assert.equal(meter.glass.material.uniforms.wet.value,wet);
    assert.equal(meter.glass.material.depthWrite,false);
  }
  bike.hide();
  assert.equal(bike.root.visible,false);
});

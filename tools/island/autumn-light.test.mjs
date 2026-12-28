import test from 'node:test';
import assert from 'node:assert/strict';
import {env, setNight, AUTUMN_SUN} from '../../src/shaders.js';

test('low street haze and leaf transmission follow autumn into and out of the night',()=>{
  const day=env.uNight.value,fall=env.uAutumn.value;
  try{
    for(const [season,night,air] of [
      [0,0,0],[1,0,1],[1,.25,.75],[1,.5,.5],[1,.75,.25],[1,1,0],
      [0,1,0],[0,.5,0],[0,0,0],[1,0,1]
    ]){
      env.uAutumn.value=season;
      setNight(night);
      assert.equal(env.uStreetAir.value,air);
      if(air===1)assert.ok(env.uSunDir.value.distanceTo(AUTUMN_SUN)<1e-6);
    }
  }finally{
    env.uAutumn.value=fall;
    setNight(day);
  }
});

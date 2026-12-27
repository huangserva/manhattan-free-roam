import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cue,stage,pattern} from '../../src/neighbours/diabolo.js';

const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
test('only a second bell in the first flight earns an encore, without resetting the clock',()=>{
  const s={age:-1};
  assert.equal(stage(s.age),'ready');assert(cue(s));assert.equal(s.age,0);
  s.age=.463;assert(!cue(s));assert(!s.encore);
  s.age=.465;assert.equal(stage(s.age),'air');assert(!cue(s));assert(s.encore);
  assert.equal(s.age,.465);assert.equal(stage(s.age,s.encore),'again');
  s.age=2.1;assert.equal(stage(s.age,s.encore),'bonus');assert(!cue(s));
  s.age=3.4;assert(cue(s));assert(!s.encore);
  s.age=1.41;assert.equal(stage(s.age),'catch');assert(!cue(s));assert(!s.encore);
});
test('stick tips and spindle respect both stick lengths and total string length through either throw',()=>{
  for(const t0 of [0,1.8,12.71])for(const bonus of [false,true]){
    let prev;
    for(let i=-1;i<=3600;i++){
      const t=i*.001;
      const p=pattern(t0+t,t,bonus);
      for(const {tip,hand} of p.arms)assert(Math.abs(len(tip,hand)-.31)<1e-10);
      assert(Math.abs(p.arms.reduce((n,{tip})=>n+len(tip,p.middle),0)-1.042)<1e-10);
      if(!p.airborne)assert.equal(len(p.centre,p.middle),0);
      if(prev){
        assert(len(prev.centre,p.centre)<.007);
        for(let j=0;j<2;j++)assert(len(prev.arms[j].hand,p.arms[j].hand)<.007);
      }
      prev=p;
    }
  }
});
test('the second arc peaks higher and both land at the same height on the taut line',()=>{
  for(const [start,T] of [[.465,.84],[1.72,1.03]]){
    const y=t=>pattern(start+t,start+t,true).centre[1];
    assert(Math.abs(y(0)-1.429)<1e-8);
    assert(Math.abs(y(T)-1.429)<1e-8);
    assert(Math.abs(y(T/2)-1.429-9.81*T*T/8)<1e-8);
    assert(Math.abs((y(.25)-2*y(.2)+y(.15))/.0025+9.81)<1e-8);
  }
});

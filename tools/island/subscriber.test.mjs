import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {guest} from './bind-rig.mjs';
import {stepsFor} from '../../src/neighbours/paper-steps.js';
import {poseSampler} from '../../src/pose.js';

const house=(n,w,landing=.512)=>({n,w,run:landing+(n-1)*.267});
const distance=(tip,target)=>Math.hypot(tip.x-target[0],tip.y-target[1],tip.z-target[2]);

test('the receiving hand contacts the actual latch and takes the paper between the shoes or to either side',async()=>{
  const {actor,release}=await guest();
  for(const n of [4,5,6,7,8])for(const w of [1.248,1.36])for(const side of [-.39,0,.39]){
    const h=house(n,w),s=stepsFor(h,side,actor.hipHeight);
    for(const t of [0,.16,.31,.415,s.pick,s.unfold,s.unfold+1]){
      const a=s.sample(t,-.93);
      actor.pose(t,a);
      if(t<=.415)assert.ok(distance(actor.hands[1],a.left)<.001);
      if(t===s.pick){
        const p=actor.hands[s.hand];
        assert.ok(Math.abs(p.x-side)<.085);
        assert.ok(Math.abs(p.y-.287)<.001&&Math.abs(p.z-(h.run-.155))<.001);
        assert.equal(a.lift,0);
        actor.rig.updateMatrixWorld(true);
        const id=(s.hand?'Left':'Right')+'HandMiddle1';
        const bone=actor.rig.getObjectByName('mixamorig'+id)||actor.rig.getObjectByName('mixamorig:'+id);
        const knuckle=bone.getWorldPosition(new Vector3());
        assert.ok(Math.hypot(knuckle.y-.22,knuckle.z-(h.run-.134))<=.05);
        assert.ok(Math.abs(knuckle.x-side)<.142);
      }
      for(let j=0;j<2;j++){
        const v=actor.feet[j].clone();v.y-=actor.ankles[j];
        assert.ok(distance(v,a.walk.feet[j])<.001);
      }
    }
    const hello=s.sample(s.unfold+1,-.87,.68);
    assert.equal(hello.read,1);assert.equal(hello.open,0);
    assert.equal(hello.greet,1);assert.ok(hello.right[1]>1.42);
  }
  release();
});
test('stepping backwards, clearing a swinging door and coming down the stoop with the render skin',async()=>{
  const {actor,release}=await guest(),p=new Vector3();
  let skin;
  actor.rig.traverse(o=>{if(o.isSkinnedMesh)skin=o;});
  const sample=poseSampler(skin),count=skin.geometry.attributes.position.count;
  assert.ok(count>5000);
  for(const [n,w,side,landing] of [[5,1.36,0],[7,1.248,-.39],[4,1.315,.39],
    [8,1.36,-.39],[6,1.36,.39,1.136],[7,1.36,0,1.136]]){
    const h=house(n,w,landing),s=stepsFor(h,side,actor.hipHeight);
    const instants=[.215,.411,.693,.718,.752,.919,1.675,2.18,3.32,s.pick,s.unfold+.38];
    for(const leg of s.steps)for(const k of [.76,.86,.92,1])instants.push(leg.at+k*(leg.end-leg.at));
    for(const t of instants){
      const a=s.sample(t,-.39);
      actor.pose(t,a);actor.rig.updateMatrixWorld(true);sample.prepare();
      const c=Math.cos(a.open),b=Math.sin(a.open),Y=.171*n;
      let worst=0;
      for(let i=0;i<count;i++){
        sample.sample(i,p);
        const {x,y,z}=p;
        const step=z<=.512?n:Math.min(n,Math.max(0,1+Math.floor((h.run-z)/.267)));
        const tread=Math.min(.171*step-y,h.run-(step-1)*.267-z);
        const u=c*(x+w/2)-b*(z-.088),v=b*(x+w/2)+c*(z-.088);
        const door=Math.min(u,w-u,y-Y+.006,Y+2.215-y,v+.067,.011-v);
        const jamb=Math.min(Math.abs(x)-w*.5+.025,z+.19,.16-z,y-Y);
        worst=Math.max(worst,tread,door,jamb);
      }
      assert.ok(worst<.001,'door or stair penetration at '+t+' was '+worst);
    }
  }
  release();
});

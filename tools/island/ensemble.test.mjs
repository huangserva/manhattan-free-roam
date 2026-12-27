import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {guest} from './bind-rig.mjs';
import {BELL_TIME,REPLY_AFTER} from '../../src/cycle/bell.js';
import {players,answer} from '../../src/neighbours/ensemble.js';
import {dutch,beat,loopPoint,pattern} from '../../src/neighbours/dutch.js';
import {kick,flight,rally} from '../../src/neighbours/kick.js';
import {chess,position} from '../../src/neighbours/chess.js';
import {passing,playbook} from '../../src/neighbours/pass.js';
import {wind,gust} from '../../src/neighbours/wind.js';
import {freeProps} from '../../src/neighbours/props.js';

const V=()=>new Vector3();
const vertex=V(),tmp=V(),delta=V();
async function setup(t,show){
  const root=new Group(),props=new Group(),locals=new Map(),assets=[];
  root.add(props);
  for(const [kit] of show.roles){
    if(locals.has(kit))continue;
    const asset=await guest(kit);
    assets.push(asset);locals.set(kit,asset.source);
  }
  const cast=players(root,{locals},show.roles);
  const play=show.show(props,{paint:0xff8844},cast);
  t.after(()=>{
    freeProps(props);
    for(const p of cast)p.body.release();
    for(const a of assets)a.release();
  });
  function pose(a,encore,start=.731){
    const m=play({t:start+a,age:a,encore,gaze:.493,dt:1/60,sound(){}});
    root.updateMatrixWorld(true);
    return m;
  }
  return {cast,props,pose};
}
function vertices(p,check){
  let bottom=10;
  p.body.rig.traverse(skin=>{
    if(!skin.isSkinnedMesh)return;
    skin.skeleton.update();
    for(let i=0;i<skin.geometry.attributes.position.count;i++){
      skin.getVertexPosition(i,vertex).applyMatrix4(skin.matrixWorld);
      bottom=Math.min(bottom,vertex.y);
      check(vertex);
    }
  });
  assert.ok(bottom>=-.002&&bottom<.58,'shoe clearance '+bottom);
  return bottom;
}

test('five group scenes offer an encore, one exposed frame and a clean restart',async t=>{
  for(const troupe of [dutch,kick,chess,wind,passing]){
    const {pose,cast}=await setup(t,troupe);
    for(const start of [.0007,.259,.553,.8,1.167,1.313,1.67,2.29]){
      const state={age:-1,encore:false};
      assert.ok(answer(state,null,troupe));
      assert.ok(!answer(state,{stage:'ready'},troupe));
      let cue=0,shot=0;
      for(let i=0;i<24*troupe.duration;i++){
        state.age=i/24;
        const m=pose(state.age,state.encore,start);
        if(m.stage==='cue'&&!cue++){
          assert.ok(state.age>=REPLY_AFTER);
          assert.equal(answer(state,m,troupe),false);
          assert.equal(state.encore,true);
        }
        if(m.shot){
          shot++;
          assert.ok(state.age<(troupe===chess?5.1:2.61));
        }
      }
      assert.ok(cue>0&&shot>0);
      state.age=troupe.duration;
      assert.ok(answer(state,null,troupe));assert.equal(state.encore,false);
      assert.equal(pose(state.age,false,start).stage==='ready',false);
      for(const p of cast){
        assert.ok(p.hands.concat(p.feet).every(pt=>Number.isFinite(pt.length())));
      }
    }
  }
});

test('even on a pass starting beside a bell strike, a visible reply is playable',()=>{
  assert.ok(REPLY_AFTER>BELL_TIME);
  for(const move of [playbook,rally]){
    for(let step=0;step<256;step++){
      const start=step/128;
      let available=0;
      for(let tick=0;tick<42;tick++){
        const age=tick/15;
        if(move(age+start,age,false).stage==='cue'){
          assert.ok(age>=REPLY_AFTER);
          assert.equal(move(age+start,age,true).stage,'again');
          available++;
        }
      }
      assert.ok(available>=8,'response shorter than half a second');
    }
  }
});

test('both counter-rotating ropes clear the central shoes on takeoff, tuck and spin',async t=>{
  const {pose,cast}=await setup(t,dutch);
  const first=.96;
  let clear=10,spun=false,jumped=false;
  const lines=[Array.from({length:49},V),Array.from({length:49},V)];
  for(let i=0;i<111;i++){
    const clock=beat*(3+i/18),age=clock-first,encore=age>.7;
    const {tips:[l,r],spin,trick}=pose(age,encore,first);
    const m=pattern(clock,first,encore);
    spun||=spin;jumped||=trick;
    lines.forEach((line,k)=>{
      for(let j=0;j<=48;j++){
        const pt=loopPoint(line[j],l[k],r[k],m,k?1:-1,j/48);
        assert.ok(pt.y>.011);
      }
      assert.ok(line[0].distanceTo(l[k])<1e-6&&line[48].distanceTo(r[k])<1e-6);
    });
    vertices(cast[0],point=>{
      for(const line of lines){
        if(point.distanceToSquared(line[24])>1.8)continue;
        const u=(point.x-line[0].x)/(line[48].x-line[0].x);
        const at=Math.round(u*48);
        for(let j=at-1;j<=at+1;j++){
          const a=line[j];
          const span=tmp.subVectors(line[j+1],a);
          const f=Math.max(0,Math.min(1,delta.copy(point).sub(a).dot(span)/span.lengthSq()));
          clear=Math.min(clear,span.multiplyScalar(f).add(a).distanceTo(point)-.0143);
        }
      }
    });
  }
  assert.ok(spun&&jumped&&clear>.018&&clear<.16,'closest rope surface '+clear);
});

test('two palms meet the ball on high and low catches for both players',async t=>{
  const {pose,cast}=await setup(t,passing);
  const point=V();
  for(let j=1;j<=4;j++){
    const start=2.315;
    for(const shift of [0,.096,.177,.317]){
      const lob=j===2||j===3;
      const clock=1.313*j+(lob?.851:.703)+shift;
      const m=pose(clock-start,true,start);
      assert.equal(m.toss,lob);
      const receiver=cast[m.end<0?0:1];
      point.set(m.x,m.y,m.z);
      const gaps=[1,1];
      const ground=vertices(receiver,u=>{
        const d=point.distanceTo(u)-.12;
        assert.ok(d>-.005);
        if(d<.01)for(let k=0;k<2;k++)
          if(u.distanceTo(receiver.hands[k])<.14)gaps[k]=Math.min(gaps[k],d);
      });
      assert.ok(gaps.every(g=>Math.abs(g)<.004),gaps.join(' '));
      if(lob&&shift===0)assert.ok(ground>.15);
    }
  }
  const impact=playbook(.264,-1,false);
  assert.ok(Math.abs(impact.y-.12)<1e-6);
  assert.ok(playbook(.244,-1,false).y>.12&&playbook(.284,-1,false).y>.12);
});

test('switching legs does not bend the airborne shuttle towards a different foot',async t=>{
  const {pose,cast,props}=await setup(t,kick);
  for(const turn of [1,2]){
    const start=turn*flight-.316;
    const feet=new Set();
    for(const again of [true,false]){
      const m=pose(.316+1.334,again,start);
      const i=turn===1?0:1;
      const leg=(i?m.right:m.left).leg;
      feet.add(leg);
      const inv=props.children[0].matrixWorld.clone().invert();
      let gap=5;
      vertices(cast[i],u=>{
        tmp.copy(u).applyMatrix4(inv);
        gap=Math.min(gap,Math.max(Math.hypot(tmp.x,tmp.z)-.032,-tmp.y,tmp.y-.036));
      });
      assert.ok(Math.abs(gap)<.003,'sole to rubber '+gap);
    }
    assert.equal(feet.size,2);
    for(let i=0;i<420;i++){
      const time=i*.013;
      const a=rally(start+time,time,false),b=rally(start+time,time,true);
      assert.deepEqual([a.x,a.y,a.z],[b.x,b.y,b.z]);
      if(time>4*flight+.32)assert.equal(a.turn,rally(start+time,-1,false).turn);
    }
  }
});

test('a second bell changes the chess reply and the pair put back exactly those pieces',async t=>{
  const {pose,cast}=await setup(t,chess);
  const start=position(-1,false);
  for(const again of [true,false]){
    assert.equal(position(1.64,false).stage,'cue');
    const playing=pose(4.657,again);
    assert.equal(playing.pawn.square,'g4');
    assert.equal(playing.reply.square,again?'h4':'f6');
    assert.equal(playing.stage,again?'mate':'miss');
    const review=position(chess.duration+.01,again);
    assert.equal(review.stage,'ready');
    assert.equal(review.pawn.square,start.pawn.square);
    assert.equal(review.reply.square,again?'d8':'g8');
    for(const age of [0,.476,.87,1.214,3.63,4.174,4.459,5.28,6.642]){
      pose(age,again);
      for(const [i,p] of cast.entries()){
        let low=5;
        vertices(p,u=>{
          if(Math.abs(u.x)<.338&&Math.abs(u.z)<.395){
            assert.ok(u.y<.651||u.y>.714,'table at '+age);
            if(Math.abs(u.x)<.231&&Math.abs(u.z)<.231)
              assert.ok(u.y<.651||u.y>.752,'board at '+age);
          }
          if(Math.abs(u.x-p.x)<.172&&Math.abs(u.z)<.213)
            low=Math.min(low,u.y-(i?.4085:.4235));
        });
        assert.ok(Math.abs(low)<.004,'chair at '+age);
      }
    }
  }
});

test('Fulton gust has a common release, two catches and a hand-off at the same point',async t=>{
  const {cast,pose,props}=await setup(t,wind);
  for(const age of [0,.17,.832,1.43,1.73]){
    const {x,y,z}=gust(age,false),b=gust(age,true);
    assert.deepEqual([x,y,z],[b.x,b.y,b.z]);
  }
  for(const early of [false,true]){
    const catchAt=gust(2,early).catchAt;
    for(const [age,i] of [[catchAt,1],[3.5,1],[4.12,1],[4.12,0],[5.024,0],[5.71,0],[6.175,0]]){
      pose(age,early);
      const inv=props.children[0].matrixWorld.clone().invert(),p=cast[i];
      let edge=9;
      const sole=vertices(p,u=>{
        if(u.distanceTo(p.hands[i])>.18)return;
        tmp.copy(u).applyMatrix4(inv);
        const r=Math.hypot(tmp.x,tmp.z/1.147);
        edge=Math.min(edge,Math.max(.115-r,r-.194,Math.abs(tmp.y-.004)-.006));
      });
      assert.ok(edge<.008,'hand to brim '+edge+' at '+age);
      assert.ok(sole<.011);
    }
  }
});

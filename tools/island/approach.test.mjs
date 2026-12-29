import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Mesh,PerspectiveCamera,Scene,ShaderMaterial,Texture} from 'three';
import {approach} from '../../src/island/horizon/approach.js';
import {riverViews} from '../../src/island/horizon/flights.js';
import {createPost} from '../../src/post.js';

test('a regular trip, pause and street view never start the Hudson queue',()=>{
  let prepared=0;
  const scene=new Scene(),camera=new PerspectiveCamera(),post={prepare:()=>prepared++};
  const street={overheadSigns(){prepared++},group:{children:[]}};
  const step=approach({scene,camera,post,street});
  step({route:'island',shot:0,time:2,active:true});
  step({route:'waterfront',shot:0,time:3,active:false});
  step({route:'waterfront',shot:0,time:.05,active:true});
  assert.equal(prepared,0);
});

test('prepare each shared surface once, leaving automatic upload hooks alone',()=>{
  const scene=new Scene(),camera=new PerspectiveCamera(),prepared=[];
  const post={prepare:item=>prepared.push(item)};
  const map=new Texture({width:80,height:80}),reactive=new Texture({width:16,height:16});
  reactive.onUpdate=()=>assert.fail('should not request a larger map');
  const mat=new ShaderMaterial({uniforms:{uPlaybills:{value:map},uStreetFacing:{value:map},uMap:{value:reactive}}});
  const a=new Mesh(new BoxGeometry(),mat),b=new Mesh(a.geometry,mat);
  a.userData.cluster=b.userData.cluster='buildings';
  a.visible=false;scene.add(a,b);
  const step=approach({scene,camera,post});
  for(let i=0;i<200;i++){
    const n=prepared.length;
    step({route:'waterfront',active:true,shot:0,time:i/20});
    assert.ok(prepared.length<=n+1);
  }
  assert.equal(prepared.length,2);
  assert.ok(prepared.includes(a)&&prepared.includes(map));
  assert.equal(a.visible,false);
  assert.equal(b.visible,true);
  assert.deepEqual(scene.children,[a,b]);
});

test('the next view collects static tiles in front of the lens one at a time',()=>{
  const scene=new Scene(),camera=new PerspectiveCamera(70,2,.4,20000),staged=[];
  const post={prepare(){},primeGeometry:g=>staged.push(g)};
  const marker=riverViews.find(v=>v.id==='brooklyn');
  const tile=([x,y,z])=>{
    const m=new Mesh(new BoxGeometry(6,6,6));
    m.geometry.computeBoundingSphere();
    m.userData.cluster='buildings';m.position.set(x,y,z);
    m.visible=false;m.updateMatrixWorld(true);scene.add(m);
    return m;
  };
  const a=tile(marker.target),b=tile(marker.target),c=tile(marker.eye.map((v,i)=>v*2-marker.target[i]));
  const step=approach({scene,post,camera});
  for(let i=0;i<210;i++){
    const n=staged.length;
    step({route:'waterfront',active:true,shot:1,time:i/30});
    assert.ok(staged.length<=n+1);
  }
  assert.equal(staged.length,2);
  assert.ok(staged.includes(a.geometry)&&staged.includes(b.geometry)&&!staged.includes(c.geometry));
  assert.ok(scene.children.every(o=>!o.visible));
  step({route:'waterfront',active:true,shot:2,time:.05});
  step({route:'waterfront',active:true,shot:1,time:2});
  assert.equal(staged.length,2);
});

test('restore the render target and scene on exceptions while preparing a cut',()=>{
  const scene=new Scene(),camera=new PerspectiveCamera(),g=new BoxGeometry();
  const original={};let target=original,wasAdded=false;
  const renderer={
    getDrawingBufferSize:size=>size.set(32,18),
    getRenderTarget:()=>target,setRenderTarget:t=>{target=t;},
    compile(_o,lens,captured){
      assert.ok(target!==original&&target.isWebGLRenderTarget);
      assert.ok(captured===scene&&lens===camera);
      throw Error('shader');
    },
    render(s){
      assert.equal(s.children.length,1);
      assert.equal(s.children[0].material.visible,false);
      assert.equal(s.children[0].geometry,g);
      wasAdded=true;
      throw Error('draw');
    }
  };
  const post=createPost(renderer,scene,camera);
  assert.throws(()=>post.prepare(new Mesh()),/shader/);
  assert.equal(target,original);
  post.enabled=false;
  post.primeGeometry(g);
  assert.throws(()=>post.render(),/draw/);
  assert.ok(wasAdded);
  assert.equal(scene.children.length,0);
  assert.ok(g.getAttribute('position').count>0);
});

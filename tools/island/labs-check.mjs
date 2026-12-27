// All mapped photo labs. No browser or saved photos required.
// The browser test separately decodes exposures and checks the real glass.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {venue} from '../../src/island/world.js';
import {callSheet} from '../../src/neighbours/places.js';
import {nearestLab,windowView} from '../../src/neighbours/lab.js';
import {createVenue} from '../../src/venues/index.js';
import {M} from '../../src/venues/parts.js';

const map=JSON.parse(readFileSync('public/island/shops.json','utf8'));
const used=new Set(),shops=map.map(row=>venue(row,used)).filter(s=>s.kind==='photo');
assert.ok(shops.length>0);
const fake={};let active=0;
const lab={acquire(){active++;return fake;},release(){active--;}};
const audit={labs:shops.length,views:0,reachableFrom:new Set(),maxTriangles:0,shots:0,
  minGlassGap:Infinity,minSideMargin:Infinity,looseVertices:0,blocked:0};
for(const site of shops){
  // Host cuts are made by city.js at runtime. Mark this qualified site
  // so the same nearest-lab selector can be tested with the real map.
  site.face=true;
  const g=createVenue(site,lab),b=g.children[0],geo=b.geometry;
  assert.equal(g.children.length,2);
  const {position:p,finish:m}=geo.attributes,boxes=g.userData.boxes;
  audit.maxTriangles=Math.max(audit.maxTriangles,geo.index.count/3);
  let front=0,dry=0;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    assert.ok(Number.isFinite(x+y+z));
    if(m.getW(i)===M.photo){
      if(z< -5){dry++;continue;}
      front++;
      audit.minGlassGap=Math.min(audit.minGlassGap,-.092-z);
      audit.minSideMargin=Math.min(audit.minSideMargin,-x-1.275,3.35+x);
    }
    if(y<.105||y>2.35||z< -4.22)continue;
    if(z>.0201||Math.abs(x)<(z<-.271?1.65:1.15)-.0001)audit.blocked++;
    if(z<-.275&&Math.abs(x)<3.296&&
        !boxes.some(q=>Math.abs(x-q.x)<q.w*.5+.002&&Math.abs(z-q.z)<q.d*.5+.002))audit.looseVertices++;
  }
  assert.equal(front,24);assert.equal(dry,20);
  audit.shots+=(front+dry-4)/4;
  for(const tall of [false,true]){
    const v=windowView(site,tall,()=>true),dist=site.d(v.x,v.z);
    assert.ok(dist>1.05&&dist<2.68&&Math.abs(site.u(v.x,v.z))<2.49);
    for(let reject=0;reject<5;reject++){
      let options=reject;
      const eye=windowView(site,tall,()=>options--===0);
      assert.ok(Math.abs(site.u(eye.x,eye.z))>2.03||site.d(eye.x,eye.z)>2.95,'sliding door masks the print');
    }
    assert.ok(Number.isFinite(v.yaw+v.pitch));audit.views++;
  }
  for(const opened of [true,false]){
    g.userData.step(opened,1);
    assert.equal(g.userData.openAmount,opened?1:0);
  }
  g.userData.dispose();
}
for(const person of callSheet()){
  const r=nearestLab(shops,person);assert.ok(r);audit.reachableFrom.add(r.id);
}
audit.nearestShops=audit.reachableFrom.size;delete audit.reachableFrom;
console.log(JSON.stringify(audit,null,2));
assert.equal(active,0);assert.ok(audit.minGlassGap>.21&&audit.minSideMargin>.10);
assert.equal(audit.blocked,0);assert.equal(audit.looseVertices,0);
assert.ok(audit.maxTriangles<36000);

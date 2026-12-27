import test from 'node:test';
import assert from 'node:assert/strict';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';
import {frontages} from '../../src/midtown/blocks-fronts.js';
import {clothBay,windowPitch,finishCloth,glassHeight} from '../../src/island/cloth.js';
import {frontsOn,firstBay} from '../../src/island/stonework.js';
import {wireBin} from '../../src/island/wire-bin.js';

const close=(x,y,eps=1e-7)=>assert.ok(Math.abs(x-y)<eps,x+' vs '+y);
function vertices(g,fn){
  for(let i=0;i<3*g.count;i+=3)fn(g.p[i],g.p[i+1],g.p[i+2],g.attrib[i+2]);
}

test('a cloth cover stays on the exact shop below for both footprint windings',()=>{
  let count=0;
  for(let st=0;st<6;st++)for(let s=7;s<240;s+=5){
    const b={st,s},len=7.5+s*.379,total=frontsOn(len);
    const n=Math.round(len/windowPitch(b)),pitch=len/n;
    for(let k=0;k<total;k++){
      const x=firstBay(k,total,n)*pitch,y=firstBay(k+1,total,n)*pitch;
      const station=x+(y-x)*.635,a=clothBay(b,len,station,true);
      const reverse=clothBay(b,len,len-station,false);
      if(y-x<3.86){assert.equal(a,null);continue;}
      close(a.u,(x+y)*.5);
      close(a.u+reverse.u,len);
      close(a.L,reverse.L);assert.equal(a.colour,reverse.colour);
      assert.ok(a.L<=y-x-.8);
      close(a.H+.256+a.fall,glassHeight(st<2?4.3:5.8)+.006);
      count++;
    }
  }
  assert.ok(count>1300);
});

test('both glass heights and all folds keep cloth, badge and struts inside a single overhead box',()=>{
  for(const st of [0,1,2,4,5])for(const width of [4.03,5.4,7.83,12.13]){
    const cap=clothBay({st,s:91},width,1.2,true);
    for(const pattern of [0,1,2,3]){
      const g=new BlockBatch(),solids=[];
      const B={g,stats:{},solid(...args){solids.push(args);}};
      finishCloth(B,{...cap,pattern,D:1.401},4);
      assert.equal(B.stats.cloth,1);
      assert.equal(solids.length,1);
      const [name,x,y,z,w,h,d]=solids[0];
      assert.equal(name,'fitted awning');assert.ok(y>2.4);
      const ids=new Set();
      vertices(g,(u,v,t,id)=>{
        ids.add(id);
        assert.ok(Math.abs(u-x)<w*.5+.00001&&Math.abs(t-z)<d*.5+.00001);
        assert.ok(v>=y&&v<=y+h+.00001);
      });
      assert.ok(ids.has(244)&&ids.has(234));
    }
  }
});

test('the fascia, enamel plate and every display pane agree on the trade in Chinatown',()=>{
  const shops=new Set();
  for(let i=0;i<32;i++){
    const b={p:[-1246,4395,-1238,4395,-1238,4386,-1246,4386],s:i+30,h:10,st:2};
    const B={g:new BlockBatch(),stats:{shops:0,escapes:0,rails:0,planters:0},
      street(){return {name:'Mulberry Street',gap:4};},
      clear(){return true;},solid(){},
      inside(x,z){return z===4395;}};
    const cloth={...clothBay(b,8,4,true),D:1.25,owner:0};
    frontages(B,{buildings:[b]}, {_cell:()=>[0],hitPoint:()=>false},-1260,4380,58,
      [{x:-1242,z:4395,nx:0,nz:1,cloth}]);
    assert.equal(B.stats.shops,1);
    assert.equal(B.stats.cloth,1);
    const tags=new Set();
    vertices(B.g,(x,y,z,id)=>tags.add(id));
    const rooms=[...tags].filter(k=>k>=60&&k<108);
    const room=(rooms[0]-60)%8;
    assert.ok(rooms.length>1&&rooms.every(k=>(k-60)%8===room));
    assert.ok(tags.has(128+room)&&tags.has(230+room));
    shops.add(room);
  }
  assert.equal(shops.size,8);
});

test('the wire liner stays inside the kerb basket even when the block is rotated',()=>{
  const g=new BlockBatch();
  for(const a of [0,.52,2.387,3.14,4.176]){
    g.reset();g.frame(1,2,.8,-.6);
    const ux=Math.cos(a),uz=Math.sin(a);
    wireBin(g,{x:3,z:4,ux,uz});
    assert.deepEqual([g.x,g.z,g.a,g.b],[1,2,.8,-.6]);
    let tiles=0;
    vertices(g,(x,y,z,k)=>{
      const u=(x-3)*ux+(z-4)*uz,v=(z-4)*ux-(x-3)*uz;
      assert.ok(Math.abs(u)<=.35001&&Math.abs(v)<=.35*Math.sin(.4*Math.PI)+.00001,'wire at '+u+' / '+v);
      assert.ok(y>=0&&y<=.9);
      if(k===242)tiles++;
    });
    assert.equal(tiles,40);
  }
});

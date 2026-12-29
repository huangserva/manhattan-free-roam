import test from 'node:test';
import assert from 'node:assert/strict';
import {MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';
import {capWidth,porch,podium,riser,tread,stoneStep} from '../../src/island/grand-stair.js';
import {parlour} from '../../src/island/parlour.js';
import {oriel} from '../../src/island/oriel.js';
import {buildGardenRoom} from '../../src/island/garden-room.js';
import {hallLight} from '../../src/island/entrances.js';
import {addPorch,preparePorches} from '../../src/island/porches.js';
import {hinge} from '../../src/island/passage.js';
import {leafUV} from '../../src/island/entry-panels.js';

const stone=0x91735a,cap=0xcab78e,iron=0x1c2024;
const material=new MeshBasicMaterial();
const close=(x,y,tolerance=.0005)=>assert.ok(Math.abs(x-y)<tolerance,[x,y].join(' vs '));
const block=()=>({g:new BlockBatch(),stats:{rails:0,planters:0},solid(){}});
function hit(mesh,origin,dir){
  const ray=new Raycaster(new Vector3(...origin),new Vector3(...dir).normalize());
  const first=ray.intersectObject(mesh,false)[0];
  assert.ok(first,'expected a surface');
  return mesh.geometry.attributes.tile.getZ(first.face.a);
}

test('the deck closes against every set-back riser, including a deep landing',()=>{
  for(const broad of [false,true])for(const depth of [porch,podium])for(let n=3;n<=8;n++){
    const width=broad?2.224:1.941,run=depth+(n-1)*tread;
    const g=new BlockBatch();
    let back;
    for(let i=0;i<n;i++){
      const first=g.count*3,front=run-i*tread,last=i===n-1;
      stoneStep(g,0,width,front,last?depth:tread,i+1,last,broad,stone,cap,stone);
      if(i)close(g.p[first+2],back);
      const tile=first+12;
      assert.equal(g.attrib[tile+2],250);
      close(g.p[tile+1],(i+1)*riser);
      close(g.p[tile+2],front);
      close(-2*g.p[tile],width-(i&&broad?capWidth:0));
      back=g.p[tile+8];
    }
    close(back,0);
    const mesh=g.mesh(material);
    // A vertical ray through the former 21 mm opening strikes the tread.
    for(let i=1;i<n;i++)for(const mm of [1,10,20])
      assert.equal(hit(mesh,[.17,4,run-i*tread-mm/1000],[0,-1,0]),250);
    mesh.geometry.dispose();
  }
});

test('all three canted panes decode to one room and meet to a millimetre',()=>{
  for(let mm=1829;mm<=1918;mm++){
    const B=block(),g=B.g,width=mm/1000;
    parlour(B,0,1.576,width,0x8cca5a,stone,iron,cap);
    let count=0;
    for(let j=0;j<g.count*3;j+=12){
      if(g.attrib[j+2]!==11)continue;
      assert.deepEqual([...g.rgb.slice(j,j+3)],[140,202,90]);
      for(let k=j;k<j+12;k+=3){
        const attr=g.attrib[k],code=Math.floor(attr*.5+.25);
        const side=(code-1)%3-1,edge=.895+.002*Math.floor((code-1)/3);
        const p=attr-2*code-.5,t=Math.abs(side)*(.5+side*p);
        assert.equal(side,count-1);
        close(g.p[k],side?side*(edge-.341+t*.341):2*p*(edge-.341),.00101);
        close(g.p[k+2],.492-.409*t);
      }
      count++;
    }
    assert.equal(count,3);
  }
});

test('upper bay UVs retain the four projections and the short attic profiles',()=>{
  for(const depth of [0,1,2,3])for(const width of [1.42,1.76,2.19,2.51])
    for(const height of [.762,1.68,1.98,2.484]){
      const B=block(),g=B.g;
      B.clear=()=>true;
      assert.equal(oriel(B,{s:61},0,width-.486,3.1,4.3,height/.6,.2,.8,17.4,1,depth<<6),1);
      let panes=0;
      for(let j=0;j<g.count*3;j+=12){
        if(g.attrib[j+2]!==11)continue;
        for(let i=0;i<4;i++){
          const k=j+3*i,x=g.attrib[k],y=1-g.attrib[k+1];
          const code=Math.floor(x*.5+.25),tier=Math.floor(.75-.5*y);
          assert.ok(code>0&&tier>0);
          assert.equal((code-1)%3,panes);
          assert.equal((tier-1)%4,depth);
          close(1.42+.03*Math.floor((code-1)/3),width,.01501);
          close(.72+.06*Math.floor((tier-1)/4),height,.03001);
          assert.equal(x-2*code,i===1||i===2?1:0);
          assert.equal(y+2*tier,i<2?1:0);
        }
        panes++;
      }
      assert.equal(panes,3);
    }
});

test('a corner pilaster no longer hides either return window',()=>{
  for(const side of [-1,1])for(const length of [.97,1.146,1.516]){
    const B=block(),w=2.32;
    buildGardenRoom(B,{u:0,w,length,side,span:1,seed:271},[stone,cap,stone,iron,iron,iron],
      1.382,()=>{},true);
    const mesh=B.g.mesh(material);
    for(const dz of [-.124,.124]){
      const eye=[side*(w/2+.4),2.621,length*.5+.02+dz];
      assert.equal(hit(mesh,eye,[-side,0,0]),11);
    }
    mesh.geometry.dispose();
  }
});

test('gaslight facets have no steel backing and the carriage lamp lights both sides',()=>{
  const g=new BlockBatch();
  hallLight(g,0,1.94,iron,stone,4);
  const mesh=g.mesh(material);
  for(let i=0;i<6;i++){
    const a=(i+.5)*Math.PI/3,x=Math.sin(a),z=Math.cos(a);
    const start=[.2*x,1.91,.408+.2*z];
    assert.equal(hit(mesh,start,[-x,0,-z]),240);
    const scanner=new Raycaster(new Vector3(...start),new Vector3(-x,0,-z),.05,.15);
    assert.equal(scanner.intersectObject(mesh,false).length,1);
  }
  mesh.geometry.dispose();
  g.reset();hallLight(g,0,1.94,iron,stone,0);
  const other=g.mesh(material);
  for(const side of [-1,1])assert.equal(hit(other,[side*.17,1.94,.408],[-side,0,0]),2);
  other.geometry.dispose();
});

test('the original door, its mouldings and mail slot turn together and reseat exactly',()=>{
  const road={k:0,c:2,n:'Perry Street',p:[-32,0,60,0],w:6};
  let mats=0;
  for(const osm of [500978792,500978972,500948472])for(const seed of [11,72,604]){
    const b={osm,s:392,st:0,home:2,h:19.4,p:[0,8,7,8,7,22,0,22]};
    const city={buildings:[b],roads:[road],island:{grid:{reserved:()=>false}}};
    preparePorches(city);
    const B=block(),g=B.g,step={},street={gap:5,name:road.n};
    g.frame(-1817.5,2307.1,Math.cos(.173),Math.sin(.173));
    Object.assign(B,{street:()=>street,clear:()=>true,frontSteps:()=>({step,slot:{}})});
    assert.ok(addPorch(B,b,7,4.3,seed,street,false,city,2));
    const door=step.entry;
    assert.ok(door);
    const {reveal,first,end,x,z,c,s,w}=door;
    const mesh=g.mesh(material),{position,normal,tile}=mesh.geometry.attributes;
    assert.equal(tile.getZ(reveal+4),19);
    assert.equal(tile.getX(reveal+4),leafUV.wood);
    const original=position.array.slice(),normals=normal.array.slice(),turn=hinge(mesh,door);
    const X=x-w*.5*c+.088*s,Z=z+w*.5*s+.088*c;
    let kick=false;
    for(let i=reveal+8;i<end;i+=4){
      if(tile.getZ(i)!==19)continue;
      if(tile.getX(i)===leafUV.mat){assert.ok(i<first);mats++;}
      if(tile.getX(i)===leafUV.brass){assert.ok(i>=first);kick=true;}
    }
    assert.ok(kick);
    for(const angle of [.31,1.598,.64]){
      turn(angle);
      for(let i=reveal;i<end;i++){
        const moved=i>=first||(i>=reveal+4&&i<reveal+8);
        const a=moved?angle:0,u=original[3*i]-X,v=original[3*i+2]-Z;
        close(position.getX(i),X+u*Math.cos(a)+v*Math.sin(a));
        close(position.getZ(i),Z-u*Math.sin(a)+v*Math.cos(a));
        assert.equal(position.getY(i),original[3*i+1]);
      }
    }
    turn(0);
    assert.deepEqual(position.array,original);
    assert.deepEqual(normal.array,normals);
    mesh.geometry.dispose();
  }
  assert.ok(mats>0);
});

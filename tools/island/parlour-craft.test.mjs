import test from 'node:test';
import assert from 'node:assert/strict';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';
import {SolidField} from '../../src/contacts.js';
import {friezeClearance,rowLevels} from '../../src/island/row-levels.js';
import {fireStairs} from '../../src/island/fire-stairs.js';
import {cornice} from '../../src/island/stonework.js';
import {architrave,frenchWindows,pairOfDoors,leadedLight} from '../../src/island/parlour-craft.js';

const stone=0xc1b79e,iron=0x262927,paint=0x234336;
function block(){
  const g=new BlockBatch(),parts=[];
  return {g,parts,solid:(...args)=>parts.push(args)};
}
function everyVertex(g,check){
  for(let i=0;i<g.count*3;i+=3){
    const [x,y,z]=g.p.subarray(i,i+3);
    assert.ok(Number.isFinite(x+y+z));
    assert.ok(Math.hypot(g.n[i],g.n[i+1],g.n[i+2])>125);
    check(x,y,z,g.attrib[i+2]);
  }
}

test('a measured cornice never cuts the upper sash, including narrow attic floors',()=>{
  for(const [fh,lintel] of [[3.3,.8],[3,.78]]){
    for(let i=640;i<=2900;i++){
      const top=i*.01,ground=4.3,{count,pitch}=rowLevels(top,ground,fh);
      const f=Math.fround;
      const avail=f(f(f(top)-f(ground))-f(.61));
      const rows=Math.max(1,Math.floor(f(f(avail/f(fh))+f(.5001))));
      assert.equal(count,rows);
      assert.ok(Math.abs(pitch-Math.min(f(4.14),f(avail/rows)))<.00001);
      const hi=ground+(count-1+lintel)*pitch;
      assert.ok(hi+.9<top);
      assert.ok(hi+.183<top-friezeClearance);
    }
  }
  assert.equal(rowLevels(5,4.3,3).count,0);
  assert.equal(rowLevels(17.5,4.3,3.3).count,4);
});

test('the four cornice profiles clear all glass and keep the roof usable',()=>{
  const profiles=new Set();
  for(let k=0;k<4;k++){
    const {g}=block();
    cornice(g,8.2,17.5-.035,k<<15,stone,iron);
    everyVertex(g,(x,y,z)=>{
      assert.ok(Math.abs(x)<4.116&&y<=17.5&&y>17.5-friezeClearance&&z<.47);
    });
    profiles.add(g.count);
  }
  assert.equal(profiles.size,4);
});

test('paired door handles face the street and stay inside the painted leaves',()=>{
  for(const width of [1.204,1.36])for(const seed of [0,3,16]){
    const {g}=block(),glass=new Set();
    pairOfDoors(g,0,1,width,paint,seed);
    everyVertex(g,(x,y,z,tile)=>{
      assert.ok(y>=1&&y<3.222&&Math.abs(x)<=width*.5&&z>.085&&z<.2);
      if(tile===255)glass.add(Math.sign(x));
    });
    assert.equal(glass.size,seed===16?0:2);
  }
});

test('leaded single-leaf glazing clears the moving latch and threshold',()=>{
  for(const width of [1.071,1.36])for(const seed of [4,11,42,157]){
    const {g}=block();
    leadedLight(g,0,.91,width,paint,seed);
    let pane=0;
    everyVertex(g,(x,y,z,id)=>{
      if(id===255)pane++;
      assert.ok(y-.91>1.018&&y-.91<2.2&&z<.16&&z>.089);
      assert.ok(Math.abs(x)<width*.39);
    });
    assert.equal(pane,4);
  }
});

test('bracketed capitals clear the lantern bracket and stair opening',()=>{
  for(const width of [1.11,1.36])for(const fluted of [false,true]){
    const {g}=block();
    architrave(g,0,0,width,stone,stone,fluted);
    everyVertex(g,(x,y,z)=>{
      assert.ok(y>2.218||Math.abs(x)>width*.5-.001);
      if(y>1.739&&y<2.131)assert.ok(z<.266);
      assert.ok(y+1.197<4.02&&z<=.476);
    });
  }
});

test('low casements have collidable railings, one continuous room and clear corners',()=>{
  for(const foot of [.868,1.228])for(const width of [1.226,1.704])for(const code of [0,7,10]){
    const B=block(),g=B.g;
    frenchWindows(B,0,foot,width,122,stone,paint,iron,.393,code);
    assert.equal(B.parts.length,1);
    const field=new SolidField(),rail=field.box(...B.parts[0]);
    assert.ok(field.hit(0,.41,foot+.13,foot+.48,.022));
    assert.ok(!field.hit(0,.51,0,1.83,.034));
    assert.ok(!field.hit(.5*width+.264,.41,0,1.83,.034));
    let windows=0;
    everyVertex(g,(x,y,z,id)=>{
      assert.ok(y>.35&&y<3.95&&z<.441);
      assert.ok(Math.abs(x)<width*.5+.221);
      if(id===11)windows++;
      if(z>.31)assert.ok(y>=rail.y0-.001&&y<=rail.y1+.001);
    });
    assert.equal(windows,4);
  }
});

test('iron stairs keep a hole in both grating and collision, plus a continuous back walk',()=>{
  for(const width of [4.25,6.8])for(const height of [2.49,3,4.14])for(const seed of [0,1,36]){
    const B=block(),field=new SolidField(),bottom=4.3+.49;
    fireStairs(B,width,4.3,height,4,seed);
    const meshes=B.parts.map(part=>field.box(...part));
    const platform=new SolidField();
    for(const part of B.parts)if(part[0]==='fire escape')platform.box(...part);
    assert.ok(meshes.every(o=>o.y0>4.1));
    let openings=0;
    everyVertex(B.g,(x,y,z,id)=>{
      assert.ok(Math.abs(x)<width*.5&&y>4.07&&z<1.14);
      if(id===241&&y>bottom+.2&&z>.5){
        assert.ok(Math.abs(x)>1.26);
        openings++;
      }
    });
    assert.ok(openings>0);
    for(let i=0;i<4;i++){
      const y=bottom+height*i;
      assert.ok(field.hit(0,.25,y-.03,y+.03,.08));
      assert.ok(field.hit(0,1.086,y+.28,y+.76,.02));
      assert.equal(!!platform.hit(0,.731,y-.03,y+.03,.07),i===0);
      if(i>0)assert.ok(!field.hit(0,.731,y-.03,y+.03,.04));
    }
  }
});

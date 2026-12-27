import test from 'node:test';
import assert from 'node:assert/strict';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';
import {entranceRoof,hallLight,grille} from '../../src/island/entrances.js';
import {SolidField} from '../../src/contacts.js';
import {blockMaterial} from '../../src/midtown/blocks-material.js';

const iron=0x191a1d,trim=0xcdb291;
function build(idx,steps,arch=false,clear=true){
  const g=new BlockBatch(),parts=[];
  const B={g,stats:{},solid:(...args)=>parts.push(args),clear:()=>clear};
  const y=steps*.171,run=.512+(steps-1)*.267;
  entranceRoof(B,-2.2,y,1.34,run,idx<<9,iron,trim,arch);
  return {g,parts,y,run};
}
test('hoods cover the landing, stay above head height and never cross the stair nose',()=>{
  for(let i=0;i<3;i++)for(let n=3;n<=7;n++){
    const {g,parts,y,run}=build(i,n);
    assert.equal(parts.length,1);
    const field=new SolidField(),hood=field.box(...parts[0]);
    assert.ok(hood.y0>=y+2.36&&hood.y1<4.1);
    assert.equal(field.hit(-2.2,.51,y+.02,y+2.12,.11),false);
    assert.ok(field.hit(-2.2,.57,y+2.49,y+2.72,.02));
    for(let j=0;j<g.count*3;j+=3){
      assert.ok(g.p[j+1]-y>2.16);
      assert.ok(g.p[j+2]<=run);
      assert.ok(Math.abs(g.p[j]+2.2)<1.06);
    }
  }
  assert.equal(build(0,5,true).parts.length,0);
  assert.equal(build(1,5,false,false).parts.length,0);
  assert.equal(build(2,2).parts.length,0);
});
test('the ironwork and both lantern designs use the trim shader, not shop atlas slots',()=>{
  const g=new BlockBatch();
  g.frame(1333,-875,Math.cos(.43),Math.sin(.43));
  for(let i=0;i<2;i++)hallLight(g,i-.5,2.61,iron,0x281e17,i*4);
  grille(g,0,.59,.37,.267,.656,-.171,iron);
  const ids=[];
  for(let i=0;i<g.count;i+=4){
    const j=i*3,id=g.attrib[j+2];
    ids.push(id);
    assert.ok(Math.hypot(g.n[j],g.n[j+1],g.n[j+2])>125);
    assert.ok(id<20||id===238||id===240);
  }
  assert.equal(ids.filter(id=>id===238).length,2);
  assert.equal(ids.filter(id=>id===240).length,7);
  const shader=String(blockMaterial);
  for(const k of [238,239,240]){
    const at=shader.indexOf('id=='+k+'.');
    assert.ok(at>0&&at<shader.indexOf('id>=112.'));
  }
});

test('each stoop has its own warm lamp vector and the next tile starts unlit',()=>{
  const g=new BlockBatch();
  const a=.526;
  g.frame(6262,-8229,Math.cos(a),Math.sin(a));
  g.face(0,1,0,2,2,0x121212);
  g.face(1,2,0,2,3,0x334433);
  g.sconce(4,.75,2.599,.408);
  g.box(3,1,.6,1,.3,.5,0xd05049,15);
  const data=g.lamps();
  for(let i=0;i<g.count;i++){
    const j=i*3;
    if(i<4||i>7){assert.equal(data[j+1],0);continue;}
    assert.ok(Math.abs(data[j]/8+g.p[j]-(g.x+.75*g.a-.408*g.b))<.063);
    assert.ok(Math.abs(data[j+2]/8+g.p[j+2]-(g.z+.75*g.b+.408*g.a))<.063);
    assert.ok(Math.abs(data[j+1]/32-2.599)<.016);
  }
  g.reset();
  g.face(1,1,0,2,2,0xffaada);
  assert.equal(g.lights.length,0);
  assert.ok(g.lamps().every(v=>v===0));
});

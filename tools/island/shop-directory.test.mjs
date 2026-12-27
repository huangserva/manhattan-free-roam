import assert from 'node:assert/strict';
import test from 'node:test';
import {shopDirectory,firstChoice,typeOfPlate,readRange} from '../../src/island/shop-directory.js';
import {teaLight} from '../../src/island/teahouse.js';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';

test('nearby shops reserve distinct names across tile edges in either travel direction',()=>{
  const shops=[],width=58;
  for(const [district,row] of ['chinatown','korea','harlem','wall'].entries()){
    for(let room=0;room<8;room++)for(let i=-4;i<=4;i++){
      const seed=((i+4)*16+room)>>>0;
      const x=i*5-1,z=district*1000+room*53;
      shops.push({x,z,seed,room,row,first:firstChoice(row,room,seed,true)});
    }
  }
  function walk(order){
    const calls=new Set(),cell=x=>Math.floor(x/width);
    const plate=shopDirectory((i,j,write)=>{
      const k=i+' '+j;
      assert.ok(!calls.has(k));calls.add(k);
      for(const {x,z,seed,room,row,first} of order)if(cell(x)===i&&cell(z)===j)write(x,z,seed,room,row,first);
    },width);
    const names={};
    for(const {x,z,seed,room,first} of order){
      const ink=plate(x,z,seed,room,first);
      assert.equal(typeOfPlate(ink),room);
      assert.ok(ink>=0&&ink<224);
      names[x+'/'+z]=ink;
    }
    return names;
  }
  const a=walk(shops),b=walk(shops.slice().reverse());
  assert.deepEqual(a,b);
  for(const x of shops)for(const y of shops){
    if(x!==y&&Math.hypot(x.x-y.x,x.z-y.z)<=readRange){
      assert.notEqual(a[x.x+'/'+x.z],a[y.x+'/'+y.z]);
    }
  }
});

test('a full group of bilingual names stays with the neighbourhood and its window stock',()=>{
  for(const city of ['chinatown','korea']){
    const min=city==='chinatown'?160:192;
    for(let room=0;room<8;room++){
      const label=firstChoice(city,room,12,true);
      const nameplate=shopDirectory((i,j,write)=>{
        if(!i&&!j)for(let s=1;s<=5;s++)write(s*6,3,s,room,city,label);
      },58);
      const values=new Set();
      for(let s=1;s<=5;s++){
        const ink=nameplate(s*6,3,s,room,label);
        assert.ok(ink===label||ink>=min&&ink<min+32);
        assert.equal(typeOfPlate(ink),room);
        values.add(ink);
      }
      assert.equal(values.size,5);
    }
  }
});

test('a silk shade is above a rider and the entire bracket is in the collision envelope',()=>{
  for(const top of [3.18,3.6])for(const key of [1,2]){
    const g=new BlockBatch(),solids=[];
    const B={g,clear:()=>true,solid(...args){solids.push(args);}};
    assert.equal(teaLight(B,6,top,1.2,key),false);
    assert.equal(teaLight({...B,clear:()=>false},7,top,2,key),false);
    assert.equal(g.count,0);
    assert.ok(teaLight(B,7,top,3,key));
    assert.equal(solids.length,1);
    const [kind,x,y,z,w,h,d]=solids[0];
    assert.equal(kind,'tea lantern');
    assert.ok(y>2.4);
    const lamps=g.lamps();
    let silk=0;
    for(let i=0;i<3*g.count;i+=3){
      assert.ok(Math.abs(g.p[i]-x)<=w/2+1e-6);
      assert.ok(g.p[i+1]>=y&&g.p[i+1]<=y+h);
      assert.ok(Math.abs(g.p[i+2]-z)<=d/2+1e-6);
      if(g.attrib[i+2]===243)silk++;
      assert.ok(lamps[i+1]>0);
    }
    assert.equal(silk,12*3*4);
  }
});

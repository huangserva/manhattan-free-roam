import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';
import {context,stats} from '../../src/midtown/block-sites.js';
import {frontages} from '../../src/midtown/blocks-fronts.js';
import {rowLevels} from '../../src/island/row-levels.js';
import {stoneRun,stoneWindow} from '../../src/island/masonry-bays.js';
import {courtWindows,overlooks} from '../../src/island/court-windows.js';
import {WIN} from '../../src/island/cloth.js';
import {arrangement} from '../../src/island/arcades.js';

function bounds(g,w,base,top,depth){
  let bad;
  for(let j=0;j<g.count*3;j+=3){
    const x=g.p[j],y=g.p[j+1],z=g.p[j+2];
    const length=g.n[j]**2+g.n[j+1]**2+g.n[j+2]**2;
    if(!(Math.abs(x)<=w*.5+.0001&&y>=base-.0001&&y<=top+.0001&&
      z>=-.0001&&z<=depth+.0001&&length>125**2)){
      bad=[x,y,z,length,j/3,g.attrib[j+2]];break;
    }
  }
  assert.equal(bad,undefined,JSON.stringify({w,base,top,depth,bad}));
}

test('five masonry families stay in their bays and clear the playable floor, fire escapes and roof',()=>{
  const g=new BlockBatch(),visited=new Set(),B={g,stats:stats()};
  for(let s=1;s<=28;s++)for(const st of [0,1])for(const top of [6.4,7.8,10,14.8,16,24,118]){
    const b={s,st},gf=4.3,[,nominal,jamb,sill,lintel]=WIN[st];
    const {pitch,count}=rowLevels(top,gf,nominal),n=Math.min(count,5);
    for(const bay of [1.87,2.11,2.8,4.6]){
      const width=bay*3,w=bay*(1-2*jamb);
      for(const from of [0,3]){
        g.reset();
        const off=bay*(from+1.5);
        const t=stoneRun(B,b,from,from+3,bay,off,gf,pitch,n,top,from===0,from===3);
        visited.add(t.family);
        for(let i=from;i<from+3;i++)for(let k=0;k<n;k++){
          const x=(i+.5)*bay-off,lo=gf+pitch*(k+sill),hi=gf+pitch*(k+lintel);
          const first=g.count;
          const flight=i===from+1;
          stoneWindow(t,x,w,bay,lo,hi,top,k,i,flight);
          if(flight)for(let j=first*3+2;j<g.count*3;j+=3){
            if(!(g.p[j]<.1))assert.fail('projection on landing');
          }
        }
        bounds(g,width,gf,top,.336);
      }
    }
  }
  assert.equal(visited.size,5);
});

test('short and oblique court windows stay inside the physical display base',()=>{
  const g=new BlockBatch();
  for(const H of [3.52,4.3,5.8])for(const w of [2.528,3.4,6.55,9.71,14.6])for(let s=0;s<32;s++){
    const solids=[],B={g,stats:stats(),solid(...a){solids.push(a);}};
    g.reset();
    const h=s%3===0?H+.966:s%3===1?H:48;
    courtWindows(B,{s,h,st:s%2},0,w,H,3);
    bounds(g,w,0,h===48?H:h,h===48?.119:.179);
    const [name,x,y,z,W,Y,D]=solids[0];
    assert.deepEqual([name,x,y,z,W,Y,D],['shop front',0,0,.0595,w,H,.119]);
    for(let j=0;j<g.count*3;j+=3){
      if(g.p[j+1]<H-.01&&g.p[j+2]>.1191)assert.fail('projects beyond collider');
    }
  }
});

test('stone around an attic grille does not seal it, even at a shallow viewing angle',()=>{
  const g=new BlockBatch(),B={g,stats:stats(),solid(){}};
  courtWindows(B,{s:56,h:6.2,st:1},1,7.3,4.3,14);
  const points=[];
  for(let j=0;j<g.count*3;j+=12){
    if(g.attrib[j+2]===3)points.push([(g.p[j]+g.p[j+3])/2,(g.p[j+1]+g.p[j+7])/2]);
  }
  assert.equal(points.length,2);
  for(const [x,y] of points)for(let j=0;j<g.count*3;j+=12){
    if(g.attrib[j+2]===3||g.n[j+2]!==127)continue;
    if(g.p[j]<x&&g.p[j+3]>x&&g.p[j+1]<y&&g.p[j+7]>y)assert.fail('solid stone behind louvres');
  }
});

function fake(roads,hitPoint=()=>false){
  const g=new BlockBatch(),slot={stats:stats()},c={hitPoint,_cell:()=>[0]};
  return context(g,c,slot,-1270,4370,roads);
}
const road={x:-1268,z:4414,ux:1,uz:0,length:56,half:3.5,name:'Street'};

test('an oblique sightline may cross a plaza, never a party wall or a shop opening',()=>{
  const B=fake([road]),args=[-1242,4395,0,1,3.4];
  assert.ok(overlooks(B,{h:7},...args));
  const blocked=fake([road],(x,z)=>z>4400&&z<4406);
  assert.ok(!overlooks(blocked,{h:7},...args));
  for(const b of [{gameShop:{}},{m:3},{lm:0},{nr:true},{cr:true},{ts:1},{wtc:1}])
    assert.ok(!overlooks(B,b,...args));
  assert.ok(!overlooks(fake([]),{},...args));
  assert.ok(!overlooks(B,{},-1242,4395,0,-1,3.4));
  assert.ok(!overlooks(B,{},-1242,4395,0,1,2.4));
  assert.ok(!overlooks(B,{},-1242,4380,0,1,3.4));
});

test('secondary frontages do not register stock or turn the side wall into a shop',()=>{
  for(const [height,width] of [[4.5,8],[21.3,3.31],[16,8]]){
    const b={s:388,h:height,st:0,p:[-1246,4395,-1246+width,4395,-1246+width,4385,-1246,4385]};
    for(const index of [true,false]){
      const B=fake([road]);
      B.inside=(x,z)=>z===4395;
      if(index)B.register=()=>assert.fail('false shop');
      frontages(B,{buildings:[b]},B.colliders,-1270,4370,58,[]);
      assert.equal(B.stats.courts,index?0:1);
      assert.equal(B.stats.shops,0);
      assert.equal(!!B.g.count,!index);
    }
  }
});

test('adjacent displays change both furniture and art without depending on load order',()=>{
  for(let seed=0;seed<101;seed++)for(const edge of [0,3,7,38]){
    let last;
    for(let unit=0;unit<16;unit++)for(let i=0;i<(unit+seed)%4+1;i++){
      const pick=arrangement(seed,edge,unit,i);
      assert.ok(pick>=0&&pick<240);
      assert.equal(pick,arrangement(seed,edge,unit,i));
      if(last!==undefined){
        assert.notEqual(pick%12,last%12);
        assert.notEqual(pick%5,last%5);
      }
      last=pick;
    }
  }
});

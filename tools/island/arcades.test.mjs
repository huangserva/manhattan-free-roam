import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene} from 'three';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';
import {court,courtStyle} from '../../src/island/arcades.js';
import {addIslandIcons,iconSites} from '../../src/island/icons.js';
import {prepareTradeCenter} from '../../src/island/trade-plans.js';
import {venue} from '../../src/island/world.js';
import {SolidField} from '../../src/contacts.js';

test('tall lobbies exclude raised parts, mapped icons, short leases and the four modelled blocks',()=>{
  const b={osm:102610,s:44,h:18,t:71,terraced:true};
  assert.equal(courtStyle({...b,st:5},'wall'),3);
  assert.ok([1,2].includes(courtStyle({...b,st:0},'wall')));
  for(const changes of [{lm:0},{m:4},{wtc:1},{nr:1},{ts:1},{h:7.9},{cr:1},{h:27,t:21,terraced:false}]){
    assert.equal(courtStyle({...b,...changes},'wall'),0);
  }
});

test('arcade panes face the street, keep their collision envelope, vary adjacent contents and survive batching',()=>{
  const g=new BlockBatch();
  for(const H of [4.3,5.8])for(const w of [4.238,5,7.89,10.12,14,15.81])for(const order of [1,2,3]){
    for(let key=1;key<=9;key++){
      g.reset();
      const solids=[],B={g,solid:(...s)=>solids.push(s),stats:{}};
      court(B,{osm:89172+key},w,H,order,key);
      assert.deepEqual(solids,[['shop front',0,0,.069,w,H,.138]]);
      assert.equal(B.stats.halls,1);
      let panes=0,last;
      for(let j=0;j<g.count*3;j+=3){
        const x=g.p[j],y=g.p[j+1],z=g.p[j+2];
        assert.ok(Math.abs(x)<=w/2+.0001&&y>=-.0001&&y<=H+.0001&&z>=-.0001&&z<=.1381,
          'out of bay '+[w,H,order,x,y,z]);
        assert.ok(Math.hypot(g.n[j],g.n[j+1],g.n[j+2])>125);
        if(j%12||g.attrib[j+2]!==251+order)continue;
        assert.equal(g.n[j+2],127);
        assert.ok(Math.abs(g.rgb[j]/16-(g.p[j+3]-x))<=.03126);
        assert.ok(Math.abs(g.rgb[j+1]/32-(g.p[j+7]-y))<=.01563);
        const ink=g.rgb[j+2];
        if(last!==undefined){
          assert.notEqual(last%5,ink%5);
          assert.notEqual(last%12,ink%12);
        }
        last=ink;
        panes++;
      }
      assert.equal(panes,Math.max(1,Math.round(w/(order===1?3.82:order===2?4.66:5.24))));
    }
  }
});

test('the island, Federal Hall and the Trade Center fit the same real sign sheet',()=>{
  // A plain node build skips labels. Run the browser branch as well, with
  // actual names, glyph slots, and canvas dimensions, without needing WebGL.
  const data=p=>JSON.parse(readFileSync(new URL('../../public/'+p+'.json',import.meta.url)));
  const houses=data('city').buildings.concat(data('island/island').buildings);
  const used=new Set();
  for(const row of data('island/shops'))houses[row[0]].gameShop=venue(row,used);
  const quarter=prepareTradeCenter(houses);
  assert.equal(quarter.length,4);
  const labels=[],canvas={getContext:()=>({
    save(){},restore(){},fillRect(x,y,w,h){assert.ok(x>=0&&y>=0&&x+w<=canvas.width&&y+h<=canvas.height);},
    scale(){},translate(){},measureText(){return {width:407};},fillText(name){labels.push(name);},
  })};
  const original=globalThis.document;
  try{
    globalThis.document={createElement:()=>canvas};
    const icons=addIslandIcons({scene:new Scene(),contacts:new SolidField(),quarter});
    assert.equal(icons.entries.length,iconSites.length+4);
    assert.ok(labels.includes('FEDERAL  HALL')&&labels.includes('4  WORLD  TRADE  CENTER'));
    assert.ok(labels.length>=21);
    icons.dispose();
  }finally{
    if(original===undefined)delete globalThis.document;
    else globalThis.document=original;
  }
});

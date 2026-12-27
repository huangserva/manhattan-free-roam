import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stockRoom} from '../../src/midtown/window-stock.js';
import {displayRows} from '../../src/midtown/blocks-atlas.js';

function render(k,second,front){
  // Record drawing commands rather than depending on installed fonts.
  const commands=[];
  let depth=0;
  function draw(name,...args){
    for(const v of args){
      assert.notEqual(v,undefined,name);
      if(typeof v==='number')assert.ok(Number.isFinite(v),name);
    }
    commands.push([name,...args]);
  }
  const c={
    save(){depth++;},restore(){assert.ok(depth>0);depth--;},
    createLinearGradient(...a){
      draw('gradient',...a);
      return {addColorStop:(...args)=>draw('stop',...args)};
    }
  };
  for(const fn of ['beginPath','fill','stroke','moveTo','lineTo','clip','rect',
    'fillText','scale','translate','rotate'])c[fn]=(...a)=>draw(fn,...a);
  const tools={c,paper:['a','b','c','d','e','f','g','h']};
  for(const key of ['oval','rect','soft'])tools[key]=(...args)=>draw(key,...args);
  stockRoom(tools,k,second,front);
  assert.equal(depth,0);
  assert.ok(commands.length>20);
  return JSON.stringify(commands);
}

test('seven shop trades paint stable, distinct walls, ends and window stock on the shared sheet',()=>{
  const parts=new Set();
  for(const trade of [0,1,2,3,4,5,7]){
    // Stereo displays predate these illustrations and use slots 32–35.
    for(const [alt,y,slot] of [[0,0,trade],[1,0,36+trade],[0,183,8+trade]]){
      assert.ok(slot<displayRows*4);
      const output=render(trade,alt,y);
      assert.equal(output,render(trade,alt,y));
      parts.add(output);
    }
  }
  assert.equal(parts.size,21);
});

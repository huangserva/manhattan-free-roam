import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handheld,touchControls} from '../../src/midtown/input-mode.js';

const device=(coarse,hover)=>query=>({matches:query==='(pointer: coarse)'?coarse:hover});

test('Android WebView with touch points but no coarse pointer gets a joystick',()=>{
  const phone={maxTouchPoints:5,userAgent:'Mobile Android 14'};
  assert.equal(touchControls(null,phone,device(false,false)),true);
  assert.equal(touchControls(null,phone,device(false,true)),true);
  assert.equal(handheld({maxTouchPoints:5},device(false,false)),true);
  assert.equal(handheld({maxTouchPoints:0},device(true,false)),true);
  assert.equal(touchControls('0',phone,device(true,false)),false);
});

test('desktop, mouse and touch laptop profiles respect manual overrides',()=>{
  const laptop={maxTouchPoints:10,userAgent:'Windows'};
  assert.equal(touchControls(null,laptop,device(false,true)),false);
  assert.equal(touchControls(null,{maxTouchPoints:0},device(false,false)),false);
  assert.equal(touchControls('1',laptop,device(false,true)),true);
});

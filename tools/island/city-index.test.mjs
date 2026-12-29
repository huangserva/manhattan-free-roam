import test from 'node:test';
import assert from 'node:assert/strict';
import {SiteReservations} from '../../src/island/kerbs.js';
import {waterfront} from '../../src/island/world.js';
import {Pedestrians} from '../../src/pedestrians.js';

test('street reservations cross packed pages and preserve strict clearance',()=>{
  const sites=new SiteReservations();
  sites.add(-4,-1901.75,8257.5,.25);
  for(let j=1;j<16385;j++)sites.add(j,j,0,.25);
  sites.add(-4,-1899.75,8257.5,.25);
  for(const j of [8191,8192,16383,16384])assert.ok(sites.busy(j,j,0));
  for(const x of [-1901.75,-1899.75]){
    assert.ok(sites.busy(-4,x,8257.5));
    // Lamp fit uses radius squared; street furniture adds the probe radius.
    assert.equal(sites.busy(-4,x+.5,8257.5),false);
    assert.equal(sites.busy(-4,x+.5,8257.5,.25),false);
    assert.ok(sites.busy(-4,x+.5,8257.5,.250001));
  }
  sites.clear();
  assert.equal(sites.busy(-4,-1901.75,8257.5),false);
  sites.add(-4,1,2,.09);
  assert.ok(sites.busy(-4,1,2));
});

test('a shared deck covers both banks and its endpoints without widening',()=>{
  const water=waterfront({
    island:{shore:[0,0,10,0,10,10,0,10]},areas:[],
    roads:[{p:[-100,-48,-100,-48,-48,-48,-48,-95],w:1.84}]
  });
  assert.equal(water(5,5),false);
  for(const [x,z] of [[-101,-48],[-100,-47],[-49,-47],[-47,-48],[-47,-95]]){
    assert.equal(water(x,z),false);
  }
  for(const [x,z] of [[-101.0001,-48],[-100,-46.9999],[-46.9999,-95],[-47,-47]]){
    assert.equal(water(x,z),true);
  }
});

test('walkers follow the same sloping bend in either direction',()=>{
  const r={k:1,p:[-94.2,10,-91.2,14,-87.2,14],y:[.9,1.9,3.9],w:2.3};
  const paths=new Pedestrians([r])._graph;
  const edge=paths.edges[0],a={},b={};
  assert.equal(edge.len,9);
  for(const [s,x,y,z] of [[0,-94.2,.9,10],[2.5,-92.7,1.4,12],[5,-91.2,1.9,14],[7,-89.2,2.9,14],[9,-87.2,3.9,14]]){
    paths.pose(edge.fwd,s,0,a);
    paths.pose(edge.rev,edge.len-s,0,b);
    for(const pose of [a,b])assert.ok(Math.hypot(pose.x-x,pose.y-y,pose.z-z)<1e-12);
    assert.ok(Math.abs(Math.abs(a.h-b.h)-Math.PI)<1e-12);
  }
});

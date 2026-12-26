import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry, Group, Mesh, InterleavedBuffer, InterleavedBufferAttribute} from 'three';
import {bake} from '../../src/cars.js';

// Packets from the web builder use consecutive floats. The uncompressed
// glTF fallback may interleave position, normal and UV in a single buffer.
test('a raw glTF body and a procedural fitting can share one geometry', () => {
  const car = new BoxGeometry(2, 1, 4), {position, normal, uv} = car.attributes;
  const buf = new InterleavedBuffer(new Float32Array(position.count * 8), 8);
  for (let i=0; i<position.count; i++) {
    buf.array.set(position.array.subarray(i*3, i*3+3), i*8);
    buf.array.set(normal.array.subarray(i*3, i*3+3), i*8+3);
    buf.array.set(uv.array.subarray(i*2, i*2+2), i*8+6);
  }
  car.setAttribute('position', new InterleavedBufferAttribute(buf,3,0));
  car.setAttribute('normal', new InterleavedBufferAttribute(buf,3,3));
  car.setAttribute('uv', new InterleavedBufferAttribute(buf,2,6));
  const group = new Group(), body = new Mesh(car);
  body.position.set(0, .5, 0);
  group.add(body, new Mesh(new BoxGeometry(.38, .15, .04)));
  const {geo} = bake(group);
  assert.ok(geo);
  assert.equal(geo.attributes.position.count, 48);
  assert.equal(geo.index.count, 72);
  assert.equal(geo.attributes.position.getY(0), position.getY(0) + .5);
  assert.equal(geo.attributes.uv.getX(2), uv.getX(2));
  assert.equal(car.attributes.position.getY(0), position.getY(0));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { counterGame } from '../../src/midtown/counter-game.js';

test('bookshop requires choosing a cover, cannot earn a second stamp', () => {
  const g = counterGame(1);
  assert.equal(g.press('KeyQ'), 'retry');
  assert.equal(g.press('ArrowLeft'), 'step');
  assert.equal(g.selected, 0);
  assert.equal(g.press('KeyQ'), 'retry');
  g.press('ArrowLeft');
  assert.equal(g.ready, true);
  assert.equal(g.press('KeyQ'), 'stamp');
  assert.equal(g.press('KeyQ'), undefined);
  assert.equal(g.press('ArrowRight'), undefined);
});
for (const rate of [16, 24, 30, 59, 120]) {
  test('clockwork train must be wound and released at ' + rate + ' Hz', () => {
    const g = counterGame(4);
    assert.equal(g.release('KeyQ'), undefined);
    g.press('KeyQ');
    g.tick(.3);
    assert.equal(g.release('KeyQ'), 'retry');
    g.press('KeyQ');
    for (let i = 0; i < rate; i++) g.tick(1 / rate);
    assert.equal(g.ready, false);
    for (let i = 0; i < rate; i++) g.tick(1 / rate);
    assert.equal(g.ready, true);
    assert.equal(g.won, false);
    assert.equal(g.release('KeyW'), undefined);
    assert.equal(g.release('KeyQ'), 'stamp');
    assert.equal(g.release('KeyQ'), undefined);
  });
  test('press crosses the mark both ways at ' + rate + ' Hz', () => {
    const g = counterGame(10);
    assert.equal(g.ready, false);
    for (let sec = 1; sec <= 4; sec++) {
      for (let i = 0; i < rate; i++) g.tick(1 / rate);
      assert.equal(g.ready, sec % 2 === 1);
    }
    assert.equal(g.press('KeyQ'), 'retry');
    assert.equal(g.press('KeyQ'), 'retry');
    for (let i = 0; i < rate * 7; i++) g.tick(1 / rate);
    assert.equal(g.assisted, true);
    assert.equal(g.ready, true);
    assert.equal(g.won, false);
    assert.equal(g.press('KeyQ'), 'stamp');
  });
}

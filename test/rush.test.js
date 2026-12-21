import test from 'node:test'
import assert from 'node:assert/strict'
import { newRush, pickSlot } from '../src/rush-game.js'

test('rush tickets use unique positions and combos pay at most 50 points', () => {
  let game = newRush(() => 0)
  for (let n = 1; n <= 10; n++) {
    const order = game.order
    assert.equal(new Set(order).size, 3)
    const before = game.score
    for (const id of order) {
      assert.ok(id >= 0 && id <= 8)
      game = pickSlot(game, id, () => 0.99)
    }
    assert.notEqual(order[2], game.order[0])
    assert.equal(game.streak, n)
    assert.equal(game.score - before, 10 * Math.min(5, n))
  }
})

test('mistakes reset the ticket and combo without erasing earned points', () => {
  let game = newRush()
  for (const id of game.order) game = pickSlot(game, id)
  const order = game.order
  game = pickSlot(game, order[0])
  assert.equal(game.index, 1)
  game = pickSlot(game, order[0])
  assert.equal(game.miss, true)
  assert.equal(game.streak, 0)
  assert.equal(game.index, 0)
  assert.equal(game.score, 10)
  assert.deepEqual(game.order, order)
})

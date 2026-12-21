// Draw three different shelf positions. Don't repeat the last tap on the next ticket.
function ticket(previous, random) {
  const choices = Array.from({ length: 9 }, (_, i) => i)
  if (previous != null) [choices[8], choices[previous]] = [previous, 8]
  const take = (n) => choices.splice(Math.floor(random() * n), 1)[0]
  return [take(previous == null ? 9 : 8), take(8), take(7)]
}

export function newRush(random = Math.random) {
  return { order: ticket(null, random), index: 0, score: 0, streak: 0, taps: 0 }
}

export function pickSlot(game, slot, random = Math.random) {
  const tap = { slot, taps: game.taps + 1 }
  if (slot !== game.order[game.index])
    return { ...game, ...tap, index: 0, streak: 0, miss: true, points: 0 }
  if (game.index < game.order.length - 1)
    return { ...game, ...tap, index: game.index + 1, miss: false, points: 0 }
  const streak = game.streak + 1
  const points = 10 * Math.min(streak, 5)
  return {
    ...tap,
    order: ticket(slot, random),
    index: 0,
    streak,
    points,
    score: game.score + points,
  }
}

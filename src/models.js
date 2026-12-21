export const defaultEngine = 'claude-haiku-5-5'
export const models = {
  [defaultEngine]: { name: 'Claude Haiku 5.5', price: 0.015 },
  gemini: { name: 'Gemini', price: 0.00015 },
}
// Planning, design and at most one repair, in whole microdollars.
export const generationCap = (id) => Math.round(models[id].price * 3e6) / 1e6

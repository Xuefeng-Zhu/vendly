import { enabled, limits } from '../quota.js'
import { models } from '../src/models.js'

export default function status(req, res) {
  const live = enabled()
  res.setHeader('Cache-Control', 'private, no-store')
  return res.json({
    hosted: true,
    enabled: live,
    monid: live,
    engines: live ? Object.keys(models) : [],
    budget: 0.1,
    limits,
  })
}

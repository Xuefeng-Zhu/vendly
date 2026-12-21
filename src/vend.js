import { defaultEngine } from './models.js'
export async function vendCustom(prompt, web, status, onProgress, engine = defaultEngine) {
  const res = await fetch('/api/vend', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(status.token ? { 'X-Vend': status.token } : {}),
      Accept: 'application/x-ndjson',
    },
    body: JSON.stringify({ prompt, web, engine, estimate: status.budget }),
  })
  if (res.status === 429) {
    const { error } = await res.json()
    throw Error(error === 'daily' ? 'daily' : 'total')
  }
  if (!res.ok) throw Error('unavailable')
  if (!res.headers.get('content-type')?.includes('ndjson')) return res.json()
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
  let pending = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) throw Error('Connection closed')
    pending += value
    const lines = pending.split('\n')
    pending = lines.pop()
    for (const line of lines) {
      const item = JSON.parse(line)
      if (item.app) return item.app
      if (item.progress) onProgress(item.progress)
    }
  }
}
export function phases(t) {
  return {
    discover: t('Finding tools…', '正在发现工具…'),
    plan: t('Matching tools to your request…', '正在匹配需求和工具…'),
    lookup: t('Fetching data…', '正在获取数据…'),
    design: t('Building your app…', '正在生成应用…'),
    deliver: t('Dispensing your app…', '正在出货…'),
    repair: t('Rebuilding the interface…', '正在修正界面…'),
  }
}

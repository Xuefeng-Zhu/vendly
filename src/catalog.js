import tokyo from './tokyo.json' with { type: 'json' }
export const types = [
  'Checklist',
  'Countdown',
  'Split',
  'Counter',
  'Ratio',
  'Tap',
  'Quiz',
  'Compare',
  'Notes',
  'Studio',
]
export const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
export const names = (t) => [
  t('Tokyo food tour', '东京美食游'),
  t('Focus timer', '专注计时'),
  t('Bill splitter', '聚餐分账'),
  t('Water tracker', '喝水打卡'),
  t('BPM tapper', '节拍测速'),
  t('Coffee brewer', '手冲咖啡'),
  t('Space quiz', '太空问答'),
  t('To-do list', '待办清单'),
  t('Beach packing', '海滩行李'),
]
export const prompts = (t) => [
  t('Plan a street food tour of Tokyo', '帮我规划东京街头美食路线'),
  t('Make a 25 minute focus timer', '做一个 25 分钟的专注计时器'),
  t('Split a $120 dinner between 4 people', '4 人平摊 120 元的晚餐'),
  t('Track 8 glasses of water', '记录每天喝 8 杯水'),
  t('Measure the BPM of a song', '测量音乐节拍'),
  t('Brew 20g of pour-over coffee', '用 20g 咖啡粉手冲咖啡'),
  t('Quiz me about space', '考考我的太空知识'),
  t('Make a to-do list', '做一个待办清单'),
  t('Pack for a beach day', '帮我准备海滩一日游行李'),
]
export function classify(s) {
  return [
    /tokyo|东京|東京/i,
    /timer|countdown|focus|pomodoro|计时|倒数|专注|番茄/i,
    /split|bill|dinner|tip calculator|分账|平摊|均摊|AA制/i,
    /water|glasses|hydration|喝水|杯水/i,
    /tempo|bpm|节拍/i,
    /pour.over|brew|冲咖啡|coffee ratio/i,
    /space quiz|quiz.*space|astronomy|太空/i,
    /checklist|to.?do|tasks|待办|任务清单/i,
    /beach|海滩|沙滩/i,
  ].findIndex((re) => re.test(s))
}
function number(s, re, d, min, max) {
  const m = s.match(re)
  return m ? clamp(Number(m[1]), min, max) : d
}
export function localApp(id, s, t) {
  const title = names(t)[id]
  const make = (kind, heading, props = {}) => ({ kind, heading, ...props })
  const list = (heading, items) => make('Checklist', heading, { items })
  const clock = (minutes) => make('Countdown', t('Minutes', '分钟'), { minutes })
  const memo = make('Notes', t('Notes', '备注'))
  const blocks = [
    () => [
      list(t('Morning · Tsukiji Outer Market', '上午 · 筑地场外市场'), [
        t('Try a rolled omelet skewer', '尝尝玉子烧串'),
        t('Share a grilled scallop', '分享一份烤扇贝'),
        t('Pick up strawberry daifuku', '买一份草莓大福'),
      ]),
      list(t('Afternoon · Asakusa', '下午 · 浅草'), [
        t('Explore Nakamise Street', '逛逛仲见世商店街'),
        t('Watch senbei grilled with soy sauce', '看看酱油仙贝的烘烤过程'),
      ]),
      memo,
    ],
    () => [
      clock(number(s, /(\d+)\s*(?:-?min|分钟|分鍾|分)/i, 25, 1, 180)),
      list(t('Focus on', '本轮任务'), []),
    ],
    () => [
      make('Split', t('Dinner bill', '餐费'), {
        amount: number(
          s,
          /[$¥￥]\s*(\d+(?:\.\d+)?)/,
          number(s, /(\d+(?:\.\d+)?)\s*(?:元|美元|dollars|usd)/i, 120, 0, 1e6),
          0,
          1e6,
        ),
        people: number(s, /(\d+)\s*(?:people|friends|ways?|persons?|人|位)/i, 4, 1, 99),
        unit: /¥|￥|(?<!美)元/.test(s) ? '¥' : '$',
      }),
    ],
    () => [
      make('Counter', t('Glasses of water', '喝水杯数'), {
        target: number(s, /(\d+)\s*(?:cups|glasses|杯)/i, 8, 1, 1000),
      }),
    ],
    () => [make('Tap', t('Tap along to the beat', '跟着节奏轻点'))],
    () => [
      make('Ratio', t('Coffee to water', '粉水比例'), {
        grams: number(s, /(\d+)\s*(?:g|克)/i, 20, 1, 500),
      }),
      clock(3),
    ],
    () => [
      make('Quiz', t('Which planet has the shortest day?', '哪颗行星的一天最短？'), {
        items: t(['Earth', 'Jupiter', 'Mars'], ['地球', '木星', '火星']),
        answer: 1,
      }),
      make('Quiz', t('Which planet is closest to the Sun?', '哪颗行星离太阳最近？'), {
        items: t(['Mercury', 'Venus', 'Mars'], ['水星', '金星', '火星']),
        answer: 0,
      }),
    ],
    () => [
      list(
        t('Tasks', '待办事项'),
        s
          .split(/[:：]/)
          .slice(1)
          .join(' ')
          .split(/[,，、;；\n]/)
          .map((x) => x.trim())
          .filter(Boolean),
      ),
      memo,
    ],
    () => [
      list(
        t('Pack for the sun', '防晒装备'),
        t(['Sunscreen', 'Hat', 'Sunglasses'], ['防晒霜', '帽子', '墨镜']),
      ),
      list(
        t('By the water', '海边用品'),
        t(['Water bottle', 'Towel', 'Swimsuit', 'Dry bag'], ['水壶', '毛巾', '泳衣', '防水袋']),
      ),
      memo,
    ],
  ][id]()
  return {
    title,
    blocks,
    id,
    prompt: s,
    mode: id === 0 ? 'archive' : 'local',
    sources: id === 0 ? tokyo.results : [],
    date: id === 0 ? tokyo.date : null,
  }
}
export function compile(blocks) {
  const refs = blocks.map((_, i) => 'part' + i)
  return [
    'root = MiniApp([' + refs.join(', ') + '])',
    ...blocks.map(({ kind }, i) => {
      if (!types.includes(kind)) throw Error('Unsupported block')
      return refs[i] + ' = ' + kind + '(' + i + ')'
    }),
  ].join('\n')
}
export function splitBill(amount, tip, people) {
  const cents = Math.round(amount * (100 + tip))
  return { each: Math.floor(cents / people) / 100, extra: cents % people, total: cents / 100 }
}

export function comparison(s, t) {
  const pieces = s
    .replace(/^(?:帮我|请|帮我做一个|please )?(?:比较|对比|compare)\s*/i, '')
    .split(
      /，?\s*(?:重点看|按|关注|考虑|根据|的(?=价格|清洗|成本|重量|续航|性能)| by | on | for | based on )\s*/i,
    )
  const split = (x) =>
    x
      .split(/(?:[,，、和与]|\s+(?:and|vs\.?|or|versus)\s+)/i)
      .map((y) => y.trim())
      .filter(Boolean)
  let items = split(pieces[0])
  const count =
    Number(s.match(/[2-5]/)?.[0]) ||
    { 两: 2, 二: 2, 三: 3, 四: 4, 五: 5 }[s.match(/[两二三四五]/)?.[0]] ||
    3
  if (items.length < 2)
    items = Array.from(
      { length: count },
      (_, i) => t('Option ', '选项 ') + String.fromCharCode(65 + i),
    )
  items = items.slice(0, 5)
  const criteria = pieces[1] ? split(pieces[1]).slice(0, 4) : []
  if (!criteria.length)
    criteria.push(...t(['Value', 'Ease of use', 'Quality'], ['性价比', '易用性', '质量']))
  return {
    title: t('Decision matrix', '对比打分表'),
    mode: 'local',
    prompt: s,
    blocks: [
      {
        kind: 'Compare',
        heading: pieces[0].slice(0, 80) || t('Compare', '比较'),
        items,
        criteria,
        scores: items.map(() => criteria.map(() => 3)),
      },
    ],
  }
}

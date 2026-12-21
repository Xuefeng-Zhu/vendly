import React from 'react'
import {
  TrendingUp,
  Plane,
  Newspaper,
  ShoppingBag,
  MessagesSquare,
  Cpu,
  Phone,
  Building2,
  Globe,
  Coins,
  Database,
  Search,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react'
import { examples } from './examples'
import checks from './coverage.json'
const captions = {
  finance: ['AAPL share calculator', '苹果股票市值计算器'],
  travel: ['SFO → LAX flights', '旧金山飞洛杉矶'],
  news: ['Space news reader', '太空探索简报'],
  shop: ['Headphone finder', '无线耳机筛选'],
  social: ['Urban gardening on Reddit', 'Reddit 城市园艺'],
  compute: ['Inference speed rankings', '模型推理速度榜'],
  phone: ['US number format', '美国号码格式检查'],
  lead: ['Company notebook', '企业调研笔记'],
  web: ['Markdown word count', '网页字数统计'],
  crypto: ['BTC converter', '比特币换算'],
  data: ['Seattle population', '西雅图人口分析'],
  search: ['OpenUI reading list', 'OpenUI 阅读清单'],
  ai: ['Color palette', '交互配色'],
}
const badges = {
  finance: [TrendingUp, '#adf0ce'],
  travel: [Plane, '#a8ddff'],
  news: [Newspaper, '#ffd175'],
  shop: [ShoppingBag, '#ffb994'],
  social: [MessagesSquare, '#e0bfff'],
  compute: [Cpu, '#bfcaff'],
  phone: [Phone, '#a7edda'],
  lead: [Building2, '#ffc6d8'],
  web: [Globe, '#b4e8f4'],
  crypto: [Coins, '#ffdf84'],
  data: [Database, '#abaeff'],
  search: [Search, '#caf3a2'],
  ai: [Sparkles, '#ffb5c5'],
}
export function Gallery({ t, pick, replays, play }) {
  const [preview, toggle] = React.useState(true)
  return (
    <div className="gallery">
      <div className="gallery-tabs">
        <button aria-pressed={preview} onClick={() => toggle(true)}>
          {t('Try a snapshot', '体验应用')}
        </button>
        <button className="edit-prompt" aria-pressed={!preview} onClick={() => toggle(false)}>
          {t('Use a prompt', '使用提示词')}
        </button>
      </div>
      <p>
        {preview
          ? t(
              'Explore interactive snapshots for free. Data stays as recorded.',
              '免费试用交互应用。数据为实测快照，打开不会再次调用工具。',
            )
          : t(
              'Choose a prompt to edit. Prices cover the original tool call only.',
              '选择需求后可修改。下方仅展示单次工具实测费用，不含应用生成。',
            )}
      </p>
      <div className="shelves">
        {Object.entries(examples).map(([key, [en, zh, a, b]]) => {
          const [Icon, color] = badges[key],
            row = checks[key]
          return (
            <button
              key={key}
              onClick={() => (preview && replays[key] ? play(replays[key]) : pick(t(a, b)))}
            >
              <span className="app-icon" style={{ background: color }}>
                <Icon />
              </span>
              <span className="slot">
                <strong>{t(en, zh)}</strong>
                <small>
                  {preview
                    ? replays[key]
                      ? t(...captions[key])
                      : t('Use prompt', '使用提示词')
                    : row.tool.split('/')[0] + ' · $' + row.cost}
                </small>
              </span>
              <ArrowUpRight />
            </button>
          )
        })}
      </div>
      <p>
        {t(
          'Tested Dec 21 UTC · Public examples only. No calls, messages or purchases.',
          '12 月 21 日 UTC 实测 · 仅公开样例，不拨号、不发消息、不下单。',
        )}
      </p>
    </div>
  )
}

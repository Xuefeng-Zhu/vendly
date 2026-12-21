import React from 'react'
import {
  CloudSun,
  CalendarDays,
  Palette,
  Wallet,
  MapPin,
  Activity,
  Music,
  Timer,
  Coffee,
  Orbit,
  CheckCheck,
  Sun,
  SlidersHorizontal,
  Sparkles,
  ShoppingBag,
  BookOpen,
  Utensils,
  Plane,
  ChartColumn,
  Shapes,
  Heart,
} from 'lucide-react'
const themes = [
  [CloudSun, '#a9ddff', /weather|meteo|天气|降雨|预报|气温/i],
  [Palette, '#ffb7d6', /color|palette|调色|配色|颜色|hsl/i],
  [Coffee, '#ffc69e', /coffee|咖啡/i],
  [MapPin, '#92e6bd', /map|tokyo|东京|城市|地图/i],
  [Timer, '#ff9478', /timer|计时|专注/i],
  [Wallet, '#9be7ac', /budget|split|expense|分账|价格|花费|账单/i],
  [Music, '#80e4e3', /music|bpm|节拍|音乐/i],
  [Orbit, '#c9b6ff', /space|planet|天文|太空/i],
  [Sun, '#ffdb57', /beach|海滩/i],
  [CheckCheck, '#96e8bb', /todo|to-do|task|待办|清单/i],
  [Heart, '#ffa5bf', /water|喝水|健康|打卡/i],
  [Plane, '#a4d5fa', /travel|trip|flight|旅游|航班|行程/i],
  [Utensils, '#feca8f', /food|meal|recipe|美食|食谱|餐/i],
  [BookOpen, '#dcbdff', /book|read|study|书|学习/i],
  [ShoppingBag, '#ffd456', /shop|product|购物|商品/i],
  [CalendarDays, '#fca897', /calendar|date|日历|日程/i],
  [Activity, '#9fea9d', /sport|run|运动|锻炼/i],
  [ChartColumn, '#b6d4ff', /chart|图表|分析/i],
  [SlidersHorizontal, '#98ead4', /compare|比较|对比/i],
  [Shapes, '#f5b9ff', /游戏|play|game/i],
  [Sparkles, '#ffda4a', /.*/],
]
export function appTheme(app) {
  return themes.find(([, , pattern]) => pattern.test((app.title ?? '') + ' ' + app.prompt))
}
export function Identity({ app }) {
  const [Icon, color] = appTheme(app)
  return (
    <span className="app-icon" style={{ backgroundColor: color }}>
      <Icon strokeWidth={2.25} />
    </span>
  )
}

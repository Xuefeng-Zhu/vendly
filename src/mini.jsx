import React, { useState, useContext, useEffect, createContext } from 'react'
import { createLibrary, defineComponent, Renderer } from '@openuidev/react-lang'
import { z } from 'zod'
import { Minus, Plus, RotateCcw, X, Check, ArrowUpRight, Play, Pause } from 'lucide-react'
import { types, compile, clamp, splitBill } from './catalog'
import { Studio, Trace, Explorer } from './studio'
const Mini = createContext(null)
const num = (v, min, max) => clamp(Math.round(Number(v)), min, max)
function Field({ label, value, min = 1, max = 1000, set, step = 1 }) {
  return (
    <label className="num">
      {label}
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) =>
          set(
            e.target.value === ''
              ? ''
              : clamp(step === 1 ? Math.round(+e.target.value) : +e.target.value, 0, max),
          )
        }
        onBlur={() => set(clamp(Number(value), min, max))}
      />
    </label>
  )
}
function Timer({ b, v, set, t }) {
  const [now, time] = useState(Date.now)
  const running = !!v.end
  const minutes = v.minutes ?? b.minutes
  const left = running ? Math.max(0, Math.ceil((v.end - now) / 1000)) : (v.left ?? minutes * 60)
  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => time(Date.now()), 250)
    return () => clearInterval(timer)
  }, [running])
  useEffect(() => {
    if (running && left === 0) set({ left: 0, end: null })
  }, [left, running])
  return (
    <>
      <div className="timer" role="timer">
        {String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}
      </div>
      <div className="controls">
        {!running && (
          <Field
            label={b.heading}
            value={minutes}
            max={180}
            set={(minutes) => set({ minutes, left: null })}
          />
        )}
        <button
          className="primary"
          disabled={!minutes}
          onClick={() => {
            const n = Date.now()
            time(n)
            set(running ? { left, end: null } : { end: n + (left || minutes * 60) * 1000 })
          }}
        >
          {running ? <Pause /> : <Play />}
          {running ? t('Pause', '暂停') : !left ? t('Again', '再来') : t('Start', '开始')}
        </button>
        <button
          className="outline"
          aria-label={t('Reset', '重置')}
          onClick={() => set({ end: null, left: null })}
        >
          <RotateCcw />
        </button>
      </div>
    </>
  )
}
function Checklist({ b, v, set, t }) {
  const [item, edit] = useState('')
  const rows = v.rows ?? b.items.map((text) => ({ text, done: false }))
  const count = rows.filter((x) => x.done).length
  return (
    <>
      <div className="between">
        <h3>{b.heading}</h3>
        <b className="mono">
          {count}/{rows.length}
        </b>
      </div>
      {rows.length > 0 && <progress max={rows.length} value={count} />}
      {rows.map((x, i) => (
        <div className="task" key={i}>
          <label>
            <input
              type="checkbox"
              checked={x.done}
              onChange={() =>
                set({ rows: rows.map((y, j) => (i === j ? { ...y, done: !y.done } : y)) })
              }
            />
            <span>{x.text}</span>
          </label>
          <button
            aria-label={t('Remove ', '删除 ') + x.text}
            onClick={() => set({ rows: rows.filter((_, j) => j !== i) })}
          >
            <X size={16} />
          </button>
        </div>
      ))}
      <form
        className="add"
        onSubmit={(e) => {
          e.preventDefault()
          if (item.trim()) {
            set({ rows: [...rows, { text: item.trim(), done: false }] })
            edit('')
          }
        }}
      >
        <input
          placeholder={t('Add an item', '添加一项')}
          aria-label={t('New item', '新项目')}
          value={item}
          maxLength={160}
          onChange={(e) => edit(e.target.value)}
        />
        <button disabled={!item.trim()} aria-label={t('Add', '添加')}>
          <Plus />
        </button>
      </form>
    </>
  )
}
function Block({ props: { index } }) {
  const { app, update, t } = useContext(Mini)
  const b = app.blocks[index],
    v = app.state?.[index] ?? {}
  const set = (patch) => update(index, patch)
  const heading = <h3>{b.heading}</h3>
  switch (b.kind) {
    case 'Studio':
      if (b.explorer) return <Explorer {...{ b, v, set, t }} />
      return <Studio {...{ b, v, set, t }} />
    case 'Checklist':
      return <Checklist {...{ b, v, set, t }} />
    case 'Notes':
      return (
        <label>
          {heading}
          <textarea
            rows="3"
            maxLength="2000"
            placeholder={t('Write a note…', '写点什么…')}
            value={v.text ?? ''}
            onChange={(e) => set({ text: e.target.value })}
          />
        </label>
      )
    case 'Countdown':
      return <Timer {...{ b, v, set, t }} />
    case 'Split': {
      const { amount = b.amount, people = b.people, tip = 0 } = v
      const { each, extra, total } = splitBill(Number(amount), Number(tip), num(people, 1, 99))
      return (
        <>
          {heading}
          <div className="controls">
            <Field
              label={t('Bill', '金额') + ' (' + b.unit + ')'}
              value={amount}
              min={0}
              step={0.01}
              max={1e6}
              set={(amount) => set({ amount })}
            />
            <Field
              label={t('People', '人数')}
              value={people}
              max={99}
              set={(people) => set({ people })}
            />
            <Field
              label={t('Tip %', '小费 %')}
              value={tip}
              min={0}
              max={100}
              set={(tip) => set({ tip })}
            />
          </div>
          {people > 0 && (
            <div className="result">
              <strong>
                {b.unit}
                {each.toFixed(2)}
              </strong>
              {t('per person', '每人')}{' '}
              {extra > 0 &&
                t(' · ' + extra + ' pay 0.01 more', ' · 其中 ' + extra + ' 人多付 0.01')}
              <p>
                {t('Total', '总额')} {b.unit}
                {total.toFixed(2)}
              </p>
            </div>
          )}
        </>
      )
    }
    case 'Counter': {
      const n = v.n ?? 0
      return (
        <>
          {heading}
          <div className="counter">
            <button className="outline" disabled={!n} onClick={() => set({ n: n - 1 })}>
              <Minus />
            </button>
            <strong>
              {n} / {b.target}
            </strong>
            <button className="primary" onClick={() => set({ n: n + 1 })}>
              <Plus />
            </button>
          </div>
          <progress max={b.target} value={n} />
          <button className="flat" onClick={() => set({ n: 0 })}>
            <RotateCcw />
            {t('Reset', '重置')}
          </button>
        </>
      )
    }
    case 'Tap': {
      const times = v.times ?? []
      const bpm =
        times.length > 1
          ? Math.round(((times.length - 1) * 60000) / (times.at(-1) - times[0]))
          : '—'
      return (
        <>
          {heading}
          <button
            className="tap"
            onClick={() => {
              const n = Date.now()
              set({ times: n - times.at(-1) > 3000 ? [n] : [...times, n].slice(-10) })
            }}
          >
            {bpm} BPM
          </button>
          <p>{t('Pause for 3 seconds to start a new beat.', '停 3 秒后重新测速。')}</p>
        </>
      )
    }
    case 'Ratio': {
      const { grams = b.grams, ratio = 16 } = v
      return (
        <>
          {heading}
          <div className="controls">
            <Field
              label={t('Coffee (g)', '咖啡粉 (g)')}
              value={grams}
              max={500}
              set={(grams) => set({ grams })}
            />
            <label>
              {t('Ratio', '比例')} 1 ∶ {ratio}
              <input
                type="range"
                min="10"
                max="20"
                value={ratio}
                onChange={(e) => set({ ratio: +e.target.value })}
              />
            </label>
          </div>
          <div className="result">
            <strong>{grams * ratio} g</strong>
            {t('water', '水')}
          </div>
        </>
      )
    }
    case 'Quiz':
      return (
        <>
          {heading}
          {b.items.map((s, i) => (
            <button
              className={'choice ' + (i === v.answer ? 'chosen' : '')}
              key={i}
              onClick={() => set({ answer: i })}
            >
              {s}
              {v.answer === i && (b.answer === i ? <Check /> : <X />)}
            </button>
          ))}
          {v.answer != null && (
            <p>{v.answer === b.answer ? t('Correct!', '答对了！') : t('Try again', '再试一次')}</p>
          )}
        </>
      )
    case 'Compare': {
      const weights = v.weights ?? b.criteria.map(() => 3)
      const items = v.items ?? b.items,
        criteria = v.criteria ?? b.criteria,
        scores = v.scores ?? b.scores
      const replace = (arr, i, value) => arr.map((x, j) => (j === i ? value : x))
      const ranked = items
        .map((name, i) => ({
          name,
          score:
            scores[i].reduce((sum, x, j) => sum + x * weights[j], 0) /
            weights.reduce((a, x) => a + x, 0),
          i,
        }))
        .sort((a, b) => b.score - a.score)
      return (
        <>
          {app.mode === 'replay' ? (
            <h3>{t('Original Monid cost · $0.00815', '原始 Monid 费用 · $0.00815')}</h3>
          ) : (
            heading
          )}
          <p>
            {['live', 'replay'].includes(app.mode)
              ? t(
                  'AI ratings from 1 to 5. Adjust scores and weights. These are estimates, not live prices.',
                  '初始评分由 AI 估计，满分 5 分。可修改分数与权重。',
                )
              : t(
                  'Enter a name and rate each option from 1 to 5. Higher is better.',
                  '输入名称，逐项打分。1 分最低，5 分最高。',
                )}
          </p>
          {app.mode === 'replay' && (
            <p>
              {t(
                'Price scores are relative. No live quotes. See sources below.',
                '价格项仅表示相对优势。原始资料见下方「生成详情」。',
              )}
            </p>
          )}
          <div
            className="matrix"
            style={{
              gridTemplateColumns:
                'minmax(80px,1.4fr) repeat(' + criteria.length + ',minmax(42px,1fr))',
            }}
          >
            <b>{t('Options', '选项')}</b>
            {criteria.map((c, j) => (
              <input
                key={j}
                aria-label={t('Criterion ', '指标 ') + (j + 1)}
                maxLength={160}
                title={c}
                value={c}
                onChange={(e) => set({ criteria: replace(criteria, j, e.target.value) })}
              />
            ))}
            {items.map((name, i) => (
              <React.Fragment key={i}>
                <input
                  aria-label={t('Option ', '选项 ') + (i + 1)}
                  title={name}
                  maxLength={160}
                  value={name}
                  onChange={(e) => set({ items: replace(items, i, e.target.value) })}
                />
                {scores[i].map((score, j) => (
                  <select
                    key={j}
                    aria-label={name + ' ' + criteria[j]}
                    value={score}
                    onChange={(e) =>
                      set({ scores: replace(scores, i, replace(scores[i], j, +e.target.value)) })
                    }
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                ))}
              </React.Fragment>
            ))}
          </div>
          <h3>{t('Importance', '权重')}</h3>
          {criteria.map((name, j) => (
            <label className="weight" key={j}>
              {name}
              <input
                type="range"
                min={1}
                max={5}
                value={weights[j]}
                onChange={(e) => set({ weights: replace(weights, j, +e.target.value) })}
              />
              {weights[j]}
            </label>
          ))}
          {ranked.map(({ name, score, i }) => (
            <div className="task ranking" style={{ '--value': score * 20 + '%' }} key={i}>
              <span>
                {name}
                <small>{scores[i].join(' / ')}</small>
              </span>
              <b>{score.toFixed(2)}</b>
            </div>
          ))}
        </>
      )
    }
  }
}
const parts = types.map((name) =>
  defineComponent({
    name,
    description: name,
    props: z.object({ index: z.number() }),
    component: function Part(p) {
      return (
        <section className="block">
          <Block {...p} />
        </section>
      )
    },
  }),
)
const MiniApp = defineComponent({
  name: 'MiniApp',
  description: 'Ordered mini app controls',
  props: z.object({ blocks: z.array(z.union(parts.map((x) => x.ref))) }),
  component: ({ props, renderNode }) => <div>{renderNode(props.blocks)}</div>,
})
const library = createLibrary({ root: 'MiniApp', components: [MiniApp, ...parts] })
export function MiniAppView({ app, update, t }) {
  const code = compile(app.blocks)
  return (
    <Mini.Provider value={{ app, update, t }}>
      <Renderer library={library} response={code} isStreaming={false} />
      <Trace trace={app.trace} t={t} data={app.blocks[0]?.data} charges={app.charges} />
      <details>
        <summary>
          {t('Under the hood', '生成详情')} · OpenUI{' '}
          {app.sources?.length || app.charges?.length ? ' + Monid' : ''}
        </summary>
        <p>{app.prompt}</p>
        {app.mode === 'archive' && (
          <p>
            {t(
              'Saved Monid search via Tavily · Local itinerary',
              '已有的 Monid / Tavily 搜索 · 本地编排',
            )}{' '}
            · {app.date}
          </p>
        )}
        {['live', 'replay'].includes(app.mode) && (
          <p>
            {t('AI-generated · Verify before relying on results', 'AI 生成 · 请核实信息')} ·{' '}
            {app.date}
          </p>
        )}
        {!app.trace &&
          app.charges?.map((x) => (
            <p key={x.tool}>
              {x.tool} · {x.cost === null ? t('Check Monid billing', '请查看账单') : '$' + x.cost}
            </p>
          ))}
        <Sources rows={app.sources} />
        <pre>{code}</pre>
      </details>
    </Mini.Provider>
  )
}
export function Sources({ rows }) {
  return rows?.map((x) => (
    <a key={x.url} href={x.url} target="_blank" rel="noreferrer">
      {x.title}
      <ArrowUpRight size={15} />
    </a>
  ))
}

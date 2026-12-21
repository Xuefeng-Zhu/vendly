import React, { useEffect, useState, useRef } from 'react'
import { RotateCcw, Layers3 } from 'lucide-react'
import variant from '@jitl/quickjs-wasmfile-release-sync'
import wasmLocation from '@jitl/quickjs-wasmfile-release-sync/wasm?url'
import { newVariant, newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core'
import { evaluate } from './engine'

let ready
function draw(node, handle, key = 0) {
  if (typeof node === 'string') return node
  const props = { ...node.props, key }
  if (
    node.children.length === 1 &&
    typeof node.children[0] === 'string' &&
    /^#[a-f0-9]{6}$/i.test(node.children[0])
  )
    props.className = 'hex-value'
  if (node.tag === 'input' && props.type === 'range' && Number(props.max) === 360)
    props.className = 'hue-slider'
  for (const k of Object.keys(props)) {
    if (k.startsWith('on')) {
      const id = props[k]
      props[k] = (e) => handle({ id, value: e.target.value, checked: e.target.checked, key: e.key })
    }
  }
  if (node.tag === 'textarea' && props.value == null) props.value = node.children.join('')
  const children = node.tag === 'textarea' ? [] : node.children.map((n, i) => draw(n, handle, i))
  return React.createElement(
    node.tag === 'Fragment' ? React.Fragment : node.tag,
    props,
    ...children,
  )
}
export function Studio({ b, v, set, t }) {
  const [view, display] = useState(null),
    [error, fail] = useState(false)
  const vm = useRef(null),
    snapshot = useRef(v.values ?? {})
  function run(event) {
    try {
      const result = evaluate(vm.current, b.code, b.data, snapshot.current, event)
      snapshot.current = result.state
      display(result.view)
      fail(false)
      if (event) set({ values: result.state })
    } catch {
      fail(true)
    }
  }
  useEffect(() => {
    let disposed = false
    ready ??= newQuickJSWASMModuleFromVariant(newVariant(variant, { wasmLocation }))
    ready
      .then((instance) => {
        if (!disposed) {
          vm.current = instance
          run()
        }
      })
      .catch(() => fail(true))
    return () => {
      disposed = true
    }
  }, [])
  return (
    <>
      {view ? (
        <div className="studio">{draw(view, run)}</div>
      ) : (
        !error && <p>{t('Opening your app…', '正在打开应用…')}</p>
      )}
      {error && (
        <p role="alert">
          {t(
            'This interaction failed. Reset the app or try a more specific request.',
            '交互运行失败。可重置应用或换个更具体的需求。',
          )}
        </p>
      )}
      <button
        className="flat reset"
        onClick={() => {
          snapshot.current = {}
          set({ values: {} })
          run()
        }}
      >
        <RotateCcw />
        {t('Reset app', '重置应用')}
      </button>
    </>
  )
}
export function Trace({ trace, t, charges, data }) {
  if (!trace) return null
  return (
    <details className="trace">
      <summary>
        <Layers3 size={16} /> {trace.selected || t('Custom logic', '自定义逻辑')} · {trace.count}{' '}
        {t('matches', '个候选工具')}
      </summary>
      <p>{trace.reason}</p>
      {trace.candidates.map((c) => (
        <div key={c.name} className="between">
          <span>
            {trace.selected === c.name ? '✓ ' : ''}
            {c.name}
          </span>
          <b>${c.price}</b>
        </div>
      ))}
      {charges?.map((c) => (
        <p key={c.tool}>
          {c.tool} ·{' '}
          {c.tokens
            ? c.tokens + ' tokens'
            : c.cost == null
              ? t('Check billing', '查看账单')
              : '$' + c.cost}
        </p>
      ))}
      {data != null && (
        <details>
          <summary>{t('Tool data snapshot', '工具数据快照')}</summary>
          <pre>{JSON.stringify(data, null, 2)}</pre>
        </details>
      )}
    </details>
  )
}

export function Explorer({ b, v, set, t }) {
  const rows = []
  function collect(value, path) {
    if (value && typeof value === 'object') {
      for (const [key, x] of Object.entries(value)) collect(x, path ? path + ' › ' + key : key)
    } else if (value != null && value !== '') rows.push([path, String(value)])
  }
  collect(b.data, '')
  const q = v.filter ?? ''
  const results = rows.filter((pair) => pair.join(' ').toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="studio">
      <div>
        <p>
          {t(
            'The custom layout failed. This local view uses the completed lookup.',
            '定制界面未生成。这里展示已成功查询的数据。',
          )}
        </p>
        <input
          type="search"
          placeholder={t('Filter fields and values', '搜索字段或内容')}
          value={q}
          onChange={(e) => set({ filter: e.target.value, limit: 40 })}
        />
        <p>
          {results.length} / {rows.length} {t('fields', '个字段')}
        </p>
        {results.slice(0, v.limit ?? 40).map(([key, value], i) => (
          <div
            key={i}
            style={{ padding: '10px 0', borderTop: '1px solid #ddd', overflowWrap: 'anywhere' }}
          >
            <small>{key}</small>
            <div>{value}</div>
          </div>
        ))}
        {results.length > (v.limit ?? 40) && (
          <button onClick={() => set({ limit: (v.limit ?? 40) + 40 })}>
            {t('Show more', '显示更多')}
          </button>
        )}
      </div>
    </div>
  )
}

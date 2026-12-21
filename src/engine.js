// No host callbacks. JSX and event handlers run entirely in a fresh QuickJS heap.
// Only plain text, drawing instructions and saved state can leave it.
const runtime = `
const handlers=[]
const Fragment="Fragment"
function h(tag,p,...children){
 p=p||{}
 if(typeof tag==="function")return tag({...p,children})
 const props={}
 for(const k of Object.keys(p)){
  if(typeof p[k]==='function')props[k]=handlers.push(p[k])-1
  else props[k]=p[k]
 }
 return {tag,props,children:children.flat(Infinity).filter(c=>c!=null&&typeof c!=="boolean")}
}
const React={createElement:h,Fragment}
const __vendNode=h
let {state,data,event}=payload
function set(patch){
 state={...state,...(typeof patch==='function'?patch(state):patch)}
}
function paint(){handlers.length=0;return App({state,set,data})}
let tree=paint()
if(event){
 const target={value:event.value,checked:event.checked,valueAsNumber:Number(event.value)}
 handlers[event.id]({target,currentTarget:target,key:event.key,preventDefault(){},stopPropagation(){}})
 tree=paint()
}
return JSON.stringify({tree,state})
`
const tags = new Set(
  'Fragment div section header footer article aside main nav h1 h2 h3 h4 h5 p b i em strong span small label button input select option textarea fieldset legend output progress meter table thead tbody tfoot tr th td caption ol ul li br hr pre code details summary time mark svg g text tspan path line circle ellipse rect polyline polygon title figure figcaption blockquote'.split(
    ' ',
  ),
)
const attributes = new Set(
  'title value checked disabled placeholder min max step maxLength type rows colSpan rowSpan readOnly multiple selected open aria-label aria-pressed aria-live viewBox width height cx cy r rx ry x y x1 y1 x2 y2 fill stroke strokeWidth strokeLinecap strokeLinejoin strokeDasharray fillOpacity opacity points d textAnchor dominantBaseline fontSize transform'.split(
    ' ',
  ),
)
const styles = new Set(
  'boxSizing accentColor display flex flexWrap flexDirection flexGrow flexShrink flexBasis alignItems alignSelf justifyContent placeItems gridTemplateColumns gridColumn gridRow gap rowGap columnGap margin marginTop marginRight marginBottom marginLeft padding paddingTop paddingRight paddingBottom paddingLeft background backgroundColor color fontWeight fontSize fontFamily lineHeight letterSpacing wordBreak textAlign textDecoration textTransform whiteSpace border borderTop borderLeft borderRight borderBottom borderRadius borderWidth borderStyle borderColor boxShadow width height maxWidth maxHeight minHeight minWidth overflow overflowX overflowY aspectRatio opacity cursor position top bottom left right transform transition'.split(
    ' ',
  ),
)
const events = new Set(['onClick', 'onChange', 'onInput', 'onKeyDown', 'onBlur', 'onDoubleClick'])
const safe = (s) =>
  typeof s === 'number'
    ? Number.isFinite(s) && Math.abs(s) <= 5000
    : typeof s === 'string' &&
      s.length <= 180 &&
      !/url|image|var\(|expression|[\\@;{}]|fixed|sticky|[0-9]{5}/i.test(
        s.replace(/#[0-9a-f]{3,8}/gi, ''),
      )
export function sanitize(tree) {
  let count = 0,
    interactive = false
  function visit(n, depth = 0) {
    if (++count > 1800 || depth > 32) throw Error('App too large')
    if (typeof n === 'number' || typeof n === 'string') return String(n)
    if (!tags.has(n?.tag) || !Array.isArray(n.children)) throw Error('Invalid element')
    const props = {}
    for (const [key, value] of Object.entries(n.props ?? {})) {
      if (key === 'style' && value && typeof value === 'object') {
        props.style = Object.fromEntries(
          Object.entries(value).filter(([k, v]) => styles.has(k) && safe(v)),
        )
      } else if (events.has(key) && Number.isInteger(value) && value >= 0) {
        props[key] = value
        interactive = true
      } else if (attributes.has(key) && ['boolean', 'number', 'string'].includes(typeof value)) {
        if (['fill', 'stroke', 'transform'].includes(key) && !safe(value)) continue
        if (
          key === 'type' &&
          !/^(number|color|text|date|time|range|checkbox|radio|button|search|week|month|datetime-local)$/.test(
            value,
          )
        )
          continue
        props[key] = value
      }
    }
    if (n.tag === 'button') props.type = 'button'
    return {
      tag: n.tag,
      props,
      children: ['input', 'hr', 'br'].includes(n.tag)
        ? []
        : n.children.map((x) => visit(x, depth + 1)),
    }
  }
  const view = visit(tree)
  if (typeof view === 'string') throw Error('Invalid root')
  return { view, interactive }
}
export function evaluate(vm, code, data, state = {}, event = null) {
  const payload = JSON.stringify({ data, state, event })
  const ctx = vm.newContext()
  try {
    ctx.runtime.setMemoryLimit(12 * 1024 * 1024)
    ctx.runtime.setMaxStackSize(512 * 1024)
    const end = Date.now() + 150
    ctx.runtime.setInterruptHandler(() => Date.now() > end)
    const result = ctx.evalCode(
      '((payload)=>{\n' +
        code +
        '\n' +
        runtime +
        '\n})(JSON.parse(' +
        JSON.stringify(payload) +
        '))',
      'app.js',
      { type: 'global' },
    )
    if (result.error) {
      result.error.dispose()
      throw Error('App could not run')
    }
    const text = result.value.consume((v) => (ctx.typeof(v) === 'string' ? ctx.getString(v) : ''))
    if (!text || text.length > 300000) throw Error('Invalid result')
    const snapshot = JSON.parse(text)
    if (
      !snapshot.state ||
      typeof snapshot.state !== 'object' ||
      JSON.stringify(snapshot.state).length > 50000
    )
      throw Error('App state too large')
    return { ...sanitize(snapshot.tree), state: snapshot.state }
  } finally {
    ctx.dispose()
  }
}

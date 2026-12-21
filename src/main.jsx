import { defaultEngine, models, generationCap } from './models.js'
import React, { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  Bookmark,
  Check,
  CircleHelp,
  CloudSun,
  Palette,
  Cloud,
  Dices,
  Grid2X2,
  Languages,
  MapPin,
  Trash2,
  X,
  ChevronDown,
  Sparkles,
} from 'lucide-react'
import { localApp, comparison, classify, prompts, names } from './catalog'
import { MiniAppView } from './mini'
import '@fontsource-variable/dm-sans'
import '@fontsource/ibm-plex-mono/500.css'
import './style.css'
import { Progress, Mechanism, deliveryMs } from './vending'
import { Rush } from './rush'
import { Gallery } from './gallery'
import { Identity } from './identity'
import { Trace } from './studio'
import { vendCustom, phases } from './vend'
import forecast from './forecast.json'
import palette from './palette.json'
import coffee from './coffee.json'
const demo = new URLSearchParams(location.search).get('demo')
const files = import.meta.glob('./samples/*.json', { eager: true, import: 'default' })
const replays = Object.fromEntries(
  Object.entries(files).map(([file, app]) => [file.split('/').pop().slice(0, -5), app]),
)
const demos = { coffee, forecast, palette, ...replays }
const preset = Object.hasOwn(demos, demo) ? demos[demo] : null

function Modal({ title, close, children, app, meta }) {
  const ref = useRef()
  useEffect(() => {
    const node = ref.current
    node.showModal()
    node.focus()
    return () => node.close()
  }, [])
  return (
    <dialog
      aria-label={title}
      ref={ref}
      tabIndex={-1}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="inside">
        <div className="between top">
          {app && <Identity app={app} />}
          <div className="heading">
            <h2>{title}</h2>
            {meta?.[0]}
          </div>
          {meta?.[1]}
          <button className="x" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
function Spark({ className }) {
  return (
    <svg className={'spark ' + className} viewBox="0 0 60 72" aria-hidden="true">
      <path
        d="M30 3Q34 32 57 36Q34 40 30 69Q26 40 3 36Q26 32 30 3Z"
        fill="currentColor"
        stroke="#131313"
        strokeWidth="3.6"
        strokeLinejoin="round"
      />
    </svg>
  )
}
function readApps() {
  try {
    return JSON.parse(localStorage.getItem('vendly.v1')) ?? []
  } catch {
    return []
  }
}
function App() {
  const [zh, language] = useState(
    !!preset ||
      (localStorage.getItem('vendly.lang') ?? (demo === 'gallery' ? 'zh' : 'en')) === 'zh',
  )
  const t = (en, cn) => (zh ? cn : en)
  const [prompt, write] = useState(''),
    [popup, show] = useState(demo === 'gallery' || demo === 'arcade' ? demo : ''),
    [active, setApp] = useState(null),
    [saved, save] = useState(readApps)
  const [status, setStatus] = useState({}),
    [engine, setEngine] = useState(defaultEngine),
    [web, setWeb] = useState(false),
    [busy, loading] = useState(false),
    [inbox, setInbox] = useState(null),
    [error, fail] = useState(''),
    [fromLibrary, origin] = useState(false)
  const input = useRef(null)
  const started = useRef(0)
  const rush = useRef(null)
  const [returnGallery, setReturnGallery] = useState(false)

  useEffect(() => {
    if (preset) {
      write(preset.prompt)
      dispense(preset)
    }
  }, [])
  useEffect(() => {
    fetch('/api/status')
      .then((r) => r.json())
      .then((s) => {
        setStatus(s)
        setEngine(s.engines?.[0] ?? defaultEngine)
      })
      .catch(() => setStatus({ enabled: false }))
  }, [])
  useEffect(() => {
    document.documentElement.lang = zh ? 'zh-CN' : 'en'
    if (!preset) localStorage.setItem('vendly.lang', zh ? 'zh' : 'en')
  }, [zh])
  const isSaved = saved.some((s) => s.key === active?.key)
  const steps = phases(t)
  const match = classify(prompt)
  const compare = /比较|对比|评选|compare|decision matrix| vs\.? /i.test(prompt)
  function persist(next) {
    try {
      localStorage.setItem('vendly.v1', JSON.stringify(next))
      save(next)
      fail('')
    } catch {
      fail(t('Storage full. Changes could not be saved.', '本地空间不足，未能保存更改。'))
    }
  }
  function edit(index, patch) {
    const next = {
      ...active,
      state: { ...active.state, [index]: { ...active.state?.[index], ...patch } },
    }
    setApp(next)
    if (isSaved) persist(saved.map((a) => (a.key === next.key ? next : a)))
  }
  function close() {
    if (busy) {
      show('')
      return
    }
    fail('')
    show(
      popup === 'app' && fromLibrary
        ? 'library'
        : popup === 'app' && returnGallery
          ? 'gallery'
          : '',
    )
    setReturnGallery(false)
  }
  function dispense(app) {
    origin(false)
    setApp({ ...app, key: crypto.randomUUID() })
    loading(false)
    show('app')
  }
  async function deliver(app, slot) {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setInbox((previous) => ({ ...previous, step: 'deliver', title: app.title, slot }))
      await new Promise((resolve) => setTimeout(resolve, deliveryMs))
    }
    dispense(app)
  }
  function vend(id, s = prompts(t)[id]) {
    if (busy) return
    write(s)
    fail('')
    show('')
    setInbox(null)
    const app = localApp(id, s, t)
    loading(true)
    deliver(app, id)
  }
  function preview() {
    if (!prompt.trim()) {
      input.current.focus()
      return
    }
    fail('')
    setInbox(null)
    setWeb(status.monid !== false)
    show('quote')
  }
  async function generate() {
    rush.current = null
    started.current = Date.now()
    loading(true)
    setInbox({ step: web ? 'discover' : 'plan' })
    fail('')
    try {
      const data = await vendCustom(
        prompt.trim(),
        web,
        status,
        (progress) => setInbox({ ...progress, repaired: progress.step === 'repair' }),
        engine,
      )
      if (data.partial) {
        show('quote')
        setInbox(data)
        fail(
          data.question ||
            (data.stage === 'empty'
              ? t(
                  'No usable records. Change your request or turn off live data.',
                  '工具没有返回有效记录。请修改条件或关闭自动取数。',
                )
              : data.stage === 'clarify'
                ? t(
                    'No suitable tool found. Add details or turn off live data.',
                    '没有匹配的数据工具。请补充需求或关闭自动取数。',
                  )
                : t(
                    'Stopped during ' +
                      (steps[data.stage] || 'generation') +
                      ' Check the available results or change your request.',
                    '未能完成「' +
                      (steps[data.stage] || '生成') +
                      '」。可以查看已有结果或修改需求。',
                  )),
        )
        return
      }
      await deliver(data)
    } catch (error) {
      show('quote')
      if (status.hosted) {
        if (error.message === 'daily')
          return fail(
            t(
              'Daily limit reached for this network. Try the free gallery or return after 00:00 UTC.',
              '本网络今日已达上限，请先试用免费快照或在 UTC 零点后再来。',
            ),
          )
        if (error.message === 'total')
          return fail(
            t(
              'The shared generation budget is used up. Try the free gallery or the nine shelf apps.',
              '本次体验预算已用完。仍可免费使用分类快照或货架应用。',
            ),
          )
        return fail(
          t(
            'Live generation is unavailable. The free gallery and shelf apps are still available.',
            '在线生成暂不可用，仍可免费使用分类快照和货架应用。',
          ),
        )
      }
      fail(
        t(
          'Could not vend. Check Monid activity before retrying. This server remembers failed attempts until restart.',
          '出货失败。请检查 Monid 账单。服务重启前不会重复提交相同请求。',
        ),
      )
    } finally {
      loading(false)
    }
  }
  const delivering = busy && inbox?.step === 'deliver'
  const titles = {
    arcade: t('Vend Rush', '出货小能手'),
    gallery: t('Explore 13 categories', '探索 13 个分类'),
    help: t('How it works', '使用说明'),
    library: t('My apps', '我的应用'),
    app: active?.title,
    quote: delivering
      ? t('Your app is ready!', '应用已就绪！')
      : busy
        ? t('Building your app', '正在生成应用')
        : t('Vend options', '选择出货方式'),
  }
  const label = names(t)
  return (
    <div className={'page ' + (zh ? 'zh' : '')}>
      {busy && !popup && inbox?.step && inbox.slot == null && (
        <button className="restore" onClick={() => show('quote')}>
          {steps[inbox.step]} <ArrowRight />
        </button>
      )}
      <header>
        <div className="wrap nav">
          <a className="brand" href="./">
            <img src="/vend.svg" alt="" />
            Vendly
          </a>
          <nav>
            <button className="lang" onClick={() => language(!zh)}>
              <Languages />
              {t('中文', 'EN')}
            </button>
            <button className="help" onClick={() => show('help')} aria-label={titles.help}>
              <CircleHelp />
              <span>{titles.help}</span>
            </button>
            <button className="outline library" onClick={() => show('library')}>
              <Grid2X2 />
              {titles.library}
              {saved.length > 0 && <b>{saved.length}</b>}
            </button>
          </nav>
        </div>
      </header>
      <main className="wrap">
        <div className="hero">
          <div className="status mono">
            <i />
            {busy ? steps[inbox.step] : t('Ready to vend', '可以出货')}
          </div>
          <h1>
            {t('App Vending', '应用')}
            <br />
            <em>
              {t('Machine', '自动售货机')}
              <svg viewBox="0 0 66 65" aria-hidden="true">
                <path
                  d="M5 39L12 4L26 7L12 41ZM22 44L49 13L59 24L27 51ZM32 56L61 47L63 60L33 63Z"
                  fill="#ffce30"
                  stroke="#121212"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
              </svg>
            </em>
          </h1>
          <p className="intro">
            {t(
              'Describe what you need and get a mini app you can use right away.',
              '说说你想做什么，取走一个即开即用的小应用。',
            )}
          </p>
          <form
            className="prompt"
            onSubmit={(e) => {
              e.preventDefault()
              preview()
            }}
          >
            <textarea
              ref={input}
              maxLength={1000}
              disabled={busy}
              aria-label={t('Describe your app', '描述你的应用')}
              placeholder={t('What kind of app do you need?', '今天想要什么样的小应用？')}
              value={prompt}
              onChange={(e) => write(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  preview()
                }
              }}
            />
            <div className="between">
              <button
                type="button"
                className="dice"
                disabled={busy}
                onClick={() =>
                  vend((match + 1 + Math.floor(Math.random() * (match < 0 ? 9 : 8))) % 9)
                }
              >
                <Dices />
                {t('Surprise me', '随机来一个')}
              </button>
              <button className="primary submit" disabled={busy}>
                {busy
                  ? delivering
                    ? t('Vending…', '出货中…')
                    : t('Building…', '制作中…')
                  : t('Vend app', '取出应用')}
                <ArrowRight />
              </button>
            </div>
          </form>
          <div className="examples">
            {[0, 10, 11].map((id, i) => {
              const Icon = [MapPin, CloudSun, Palette][i]
              return (
                <button
                  key={id}
                  disabled={busy}
                  onClick={
                    id === 11
                      ? () => {
                          write(palette.prompt)
                          dispense(palette)
                        }
                      : id === 10
                        ? () => {
                            write(forecast.prompt)
                            dispense(forecast)
                          }
                        : () => vend(id)
                  }
                >
                  <Icon />
                  {id === 11
                    ? t('Color lab', '配色工作台')
                    : id === 10
                      ? t('Rain planner', '降雨筛选')
                      : label[id]}
                </button>
              )
            })}
            <button className="browse" disabled={busy} onClick={() => show('gallery')}>
              <Grid2X2 />
              {t('All 13 categories', '全部 13 类')}
            </button>
          </div>
        </div>
        <div className="art">
          <Spark className="a" />
          <Spark className="b" />
          <Spark className="c" />
          <div className="machine">
            <img
              src="/machine.png"
              draggable="false"
              alt={t('Vending machine with nine mini apps', '售货机里有九个应用')}
            />
            {label.map((name, id) => (
              <button
                key={id}
                className="item"
                aria-label={t('Vend ', '取出') + name}
                title={name}
                disabled={busy}
                style={{
                  left: 9.5 + (id % 3) * 17.7 + '%',
                  top: 22.5 + Math.floor(id / 3) * 18.3 + '%',
                }}
                onClick={() => vend(id)}
              />
            ))}
            <button
              className="red"
              aria-label={t('Vending machine button', '出货按钮')}
              disabled={busy}
              onClick={() => (prompt.trim() ? preview() : vend(Math.floor(Math.random() * 9)))}
            />
            {busy && !popup && inbox?.step && (
              <Mechanism step={inbox.step} app={{ title: inbox.title, prompt }} slot={inbox.slot} />
            )}
          </div>
        </div>
      </main>
      <footer className="wrap">
        <span>
          {t('Powered by', '技术支持')} <b>OpenUI</b> × <b>Monid</b>
        </span>
        <button
          disabled={busy}
          onClick={() => {
            if (prompt.trim()) preview()
            else show('help')
          }}
        >
          <Cloud />
          {status.enabled ? t('Monid configured', 'Monid 已配置') : t('Local mode', '本地模式')}
          <ChevronDown />
        </button>
      </footer>
      {popup && (
        <Modal
          key={popup === 'quote' && busy ? 'progress' : popup}
          title={titles[popup]}
          close={close}
          app={popup === 'app' ? active : null}
          meta={
            popup === 'app' && active
              ? [
                  <span key="stamp" className="stamp">
                    {active.mode === 'local'
                      ? t('Local app', '本地应用')
                      : ['archive', 'replay'].includes(active.mode)
                        ? t('Monid replay', 'Monid 回放')
                        : (models[active.engine]?.name ?? 'Monid AI')}
                    {active.date ? '  ·  ' + active.date : ''}
                  </span>,
                  <div className="meta" key="save">
                    <button
                      className="flat"
                      disabled={isSaved}
                      aria-label={t('Save app', '保存应用')}
                      onClick={() => persist([active, ...saved])}
                    >
                      {isSaved ? <Check /> : <Bookmark />}
                      <span>{isSaved ? t('Saved', '已保存') : t('Save', '保存')}</span>
                    </button>
                  </div>,
                ]
              : null
          }
        >
          {popup === 'arcade' && (
            <div className="practice vend-scene">
              <Rush t={t} session={rush} />
            </div>
          )}
          {popup === 'gallery' && (
            <Gallery
              replays={replays}
              play={(app) => {
                setReturnGallery(true)
                dispense(app)
              }}
              t={t}
              pick={(s) => {
                write(s)
                close()
                setTimeout(() => input.current.focus(), 40)
              }}
            />
          )}
          {popup === 'help' && (
            <div className="guide">
              <h3>01　{t('Pick a shortcut', '直接选一个')}</h3>
              <p>
                {t(
                  'Tap any of the nine icons on the machine or try Surprise me. These apps work locally for free. Tokyo uses a saved Monid search.',
                  '点击售货机上的九个图标或随机出货。本地应用免费，东京路线使用已有的 Monid 搜索记录。',
                )}
              </p>
              <h3>02　{t('Or describe your own', '也可以自己描述')}</h3>
              <p>
                {t(
                  'Choose a category or write your own prompt. Monid finds data tools and the selected model builds custom controls. Use public information only.',
                  '选择一个分类或输入新的需求。Monid 发现工具，所选模型生成定制界面和交互逻辑。只使用公开信息。',
                )}
              </p>
              <h3>03　{t('Keep your favorites', '保留喜欢的应用')}</h3>
              <p>
                {t(
                  'Save an app once. Changes then stay in My apps in this browser.',
                  '保存后，所有改动都会自动保存在当前浏览器的「我的应用」里。',
                )}
              </p>
            </div>
          )}
          {popup === 'library' && (
            <>
              {!saved.length && (
                <p>
                  {t(
                    'No saved apps yet. Vend one and tap Save app to keep it here.',
                    '还没有收藏。出货后点击「保存应用」即可。',
                  )}
                </p>
              )}
              {saved.map((a) => (
                <div className="saved" key={a.key}>
                  <button
                    onClick={() => {
                      setApp(a)
                      origin(true)
                      show('app')
                    }}
                  >
                    <Identity app={a} />
                    {a.title}
                    <ArrowRight />
                  </button>
                  <button
                    aria-label={t('Delete ', '删除') + a.title}
                    onClick={() => {
                      if (confirm(t('Delete this saved app?', '删除已保存的应用？')))
                        persist(saved.filter((x) => x.key !== a.key))
                    }}
                  >
                    <Trash2 />
                  </button>
                </div>
              ))}
            </>
          )}
          {popup === 'quote' && busy && (
            <Progress
              session={rush}
              started={started.current}
              minimize={close}
              inbox={inbox}
              t={t}
              steps={steps}
              prompt={prompt}
              web={web}
            />
          )}
          {popup === 'quote' && !busy && (
            <>
              <p className="query">{prompt}</p>
              {compare && (
                <button
                  className="outline full"
                  disabled={busy}
                  onClick={() => dispense(comparison(prompt, t))}
                >
                  {t('Editable comparison · Free', '可编辑对比打分表 · 免费')}
                  <ArrowRight />
                </button>
              )}
              {match >= 0 && !compare && (
                <button
                  className="outline full"
                  disabled={busy}
                  onClick={() => vend(match, prompt)}
                >
                  {label[match]} · {t('Free local app', '免费本地应用')}
                  <ArrowRight />
                </button>
              )}
              <h3>
                <Sparkles /> {t('Custom app', '定制应用')}
              </h3>
              {status.enabled ? (
                <>
                  <label className="model-choice">
                    {t('App model', '生成模型')}
                    <select
                      value={engine}
                      disabled={busy}
                      onChange={(e) => {
                        setEngine(e.target.value)
                        setInbox(null)
                        fail('')
                      }}
                    >
                      {status.engines.map((id) => (
                        <option key={id} value={id}>
                          {models[id].name} · Monid
                        </option>
                      ))}
                    </select>
                  </label>
                  <p>
                    {t(
                      'Gallery prompts use tested tools when available. Edit the prompt for automatic selection. Use public data only.',
                      '原样使用分类示例会优先匹配实测工具，改写后由模型自动选择。请勿输入隐私信息。',
                    )}
                  </p>
                  {status.monid !== false && (
                    <label className="web">
                      <input
                        type="checkbox"
                        disabled={busy}
                        checked={web}
                        onChange={(e) => {
                          setWeb(e.target.checked)
                          setInbox(null)
                          fail('')
                        }}
                      />
                      {t('Auto-discover data tools', '自动发现并按需调用数据工具')}
                    </label>
                  )}
                  <p>
                    {web &&
                      t(
                        'Monid checks the catalog and can run one public lookup. ',
                        'Monid 会按需求查找工具，最多执行一次公开数据查询。',
                      )}
                    {status.hosted
                      ? t(
                          'Up to 3 attempts per IP per UTC day, 20 total across this demo. Failed attempts count. Use public data only.',
                          '每个 IP 每个 UTC 日限 3 次，本次演示共 20 次，失败也计入次数。请仅使用公开数据。',
                        )
                      : t(
                          'Includes planning, generation and one optional repair. Repeated requests reuse this session’s result.',
                          '费用包含规划、生成和最多一次修正。相同需求会复用本次服务的结果。',
                        )}
                  </p>
                  <button
                    className="primary full"
                    disabled={busy || inbox?.partial}
                    onClick={generate}
                  >
                    {t('Generate · up to $', '生成应用 · 最多 $') +
                      (web ? status.budget.toFixed(2) : generationCap(engine))}
                  </button>
                </>
              ) : (
                <p>
                  {status.hosted
                    ? t(
                        'Try a free gallery app while live generation is offline.',
                        '实时生成关闭时，可以免费试用分类快照。',
                      )
                    : t(
                        'Set MONID_API_KEY on the local server and restart to enable custom generation.',
                        '在本地服务端配置 MONID_API_KEY 并重启，即可启用自定义生成。',
                      )}
                </p>
              )}
              {match < 0 && !compare && (
                <button
                  className="flat"
                  disabled={busy}
                  onClick={() => vend(7, 'To-do: ' + prompt)}
                >
                  {t('Make a free checklist from this text', '用以上文字创建免费清单')}
                  <ArrowRight />
                </button>
              )}
              {inbox?.trace && <Trace t={t} {...inbox} />}
              {inbox?.partial && inbox.data && ['design', 'repair'].includes(inbox.stage) && (
                <button
                  className="primary full explore-data"
                  onClick={() => {
                    fail('')
                    dispense({
                      title: t('Explore tool data', '浏览工具数据'),
                      mode: 'local',
                      prompt,
                      trace: inbox.trace,
                      charges: inbox.charges,
                      blocks: [{ kind: 'Studio', explorer: true, data: inbox.data }],
                    })
                  }}
                >
                  {t('Open local data explorer', '用本地浏览器查看并筛选数据')}
                </button>
              )}
              {inbox?.partial && (
                <button
                  className="flat"
                  onClick={() => {
                    close()
                    setTimeout(() => input.current.focus(), 50)
                  }}
                >
                  {t('Edit request', '补充需求')}
                </button>
              )}
            </>
          )}
          {popup === 'app' && (
            <>
              <MiniAppView key={active.key} app={active} update={edit} t={t} />
            </>
          )}
          {error && <p role="alert">{error}</p>}
        </Modal>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)

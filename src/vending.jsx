import React, { useEffect, useState } from 'react'
import { Check, Minus, Clock3, Gamepad2 } from 'lucide-react'
import { appTheme } from './identity'
import './vending.css'
import { Rush } from './rush'

// Coordinates follow the glass, keypad and delivery slot of the original cabinet.
export const deliveryMs = 1150
const cells = Array.from({ length: 9 }, (_, i) => [
  225 + (i % 3) * 201,
  416 + Math.floor(i / 3) * 250,
])
const codes = { discover: '?', plan: '•••', lookup: '↓', design: 'UI', repair: '↻', deliver: 'OK' }
const star = 'M0 -45 Q6 -7 37 0 Q6 7 0 45 Q-6 7 -37 0 Q-6 -7 0 -45Z'

function Cartridge({ app }) {
  const [Icon, color] = appTheme(app)
  return (
    <g stroke="#101115" strokeWidth="12" strokeLinejoin="round">
      <rect x="-128" y="-124" width="278" height="278" rx="64" fill="#15171a" />
      <rect x="-142" y="-142" width="276" height="276" rx="64" fill={color} />
      <path d="M-120 -72Q-114 -116 -69 -120" stroke="white" strokeLinecap="round" fill="none" />
      <Icon x="-88" y="-88" width="172" height="172" strokeWidth={2.5} color="#111" />
    </g>
  )
}

function Assembly({ step, app }) {
  const dropping = step === 'deliver'
  return (
    <>
      <g className="workshop">
        <rect
          x="85"
          y="273"
          width="650"
          height="779"
          rx="41"
          fill="#102346"
          stroke="#101114"
          strokeWidth="9"
        />
        <path
          d="M120 340H702 M120 420H702 M120 500H702 M120 580H702 M120 660H702 M120 740H702 M120 820H702 M120 900H702"
          fill="none"
          stroke="#304777"
          strokeWidth="9"
          strokeDasharray="10 70"
          strokeLinecap="round"
        />
        {[145, 675].map((x) => (
          <g key={x}>
            <path d={'M' + x + ' 338v575'} stroke="#020913" strokeWidth="35" />
            <path d={'M' + x + ' 338v575'} stroke="#a8c0da" strokeWidth="16" />
          </g>
        ))}
        <rect
          x="107"
          y="295"
          width="606"
          height="88"
          rx="28"
          fill="#3656a4"
          stroke="#090f20"
          strokeWidth="11"
        />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect
            key={i}
            x={222 + 80 * i}
            y="323"
            width="54"
            height="31"
            rx="12"
            fill="#70ffd4"
            className="led"
            style={{ animationDelay: i * 0.16 + 's' }}
          />
        ))}
        <g className="line-rollers" stroke="#0a101b" strokeWidth="10">
          <rect x="103" y="897" width="613" height="132" rx="64" fill="#91addb" />
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i} transform={'translate(' + (188 + i * 111) + ' 963)'}>
              <circle r="43" fill="#ffe391" />
              <path d="M-20 0H20 M0 -20V20" className="roller" strokeLinecap="round" />
            </g>
          ))}
        </g>
      </g>
      <g transform="translate(413 654)">
        <g className={dropping ? 'dispensed' : 'manufacturing'}>
          <Cartridge app={app} />
        </g>
      </g>
      {!dropping && (
        <g className="scanner">
          <path d="M151 443H668" stroke="#2cfec2" strokeWidth="47" opacity=".26" />
          <path d="M151 443H668" stroke="#94ffe9" strokeWidth="11" />
          {[145, 675].map((x) => (
            <rect
              key={x}
              x={x - 37}
              y="392"
              width="74"
              height="102"
              rx="19"
              fill="#ffca39"
              stroke="#0b141f"
              strokeWidth="10"
            />
          ))}
        </g>
      )}
      {!dropping &&
        [
          [243, 485],
          [592, 726],
          [250, 800],
        ].map(([x, y], i) => (
          <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
            <path
              className="glint"
              d={star}
              fill="#ffda35"
              style={{ animationDelay: -i * 0.45 + 's' }}
            />
          </g>
        ))}
    </>
  )
}

export function Mechanism({ step, app, slot }) {
  const ready = step === 'deliver'
  const build = ready || step === 'design' || step === 'repair'
  return (
    <svg
      className={'mechanism ' + step}
      style={{ '--delivery-time': deliveryMs + 'ms' }}
      viewBox="0 0 1122 1402"
      aria-hidden="true"
    >
      <rect x="794" y="292" width="148" height="74" rx="18" fill="#070808" />
      <text
        x="869"
        y="354"
        fill="#69ff89"
        fontFamily="monospace"
        fontWeight="bold"
        fontSize="68"
        textAnchor="middle"
      >
        {codes[step]}
      </text>
      {!build &&
        cells.map(([x, y], i) => (
          <rect
            key={i}
            className="slot-light"
            x={x - 93}
            y={y - 90}
            rx="43"
            width="185"
            height="181"
            stroke="#ffffae"
            strokeWidth="16"
            fill="#fff6a8"
            fillOpacity=".35"
            style={{ animationDelay: (step === 'plan' ? 8 - i : i) * 0.18 + 's' }}
          />
        ))}
      {step === 'lookup' && (
        <g className="download">
          <path d="M101 330H720" stroke="#05ffff" strokeWidth="19" />
          <path d="M101 330H720" stroke="#fff" strokeWidth="6" />
        </g>
      )}
      {build && slot == null && <Assembly step={step} app={app} />}
      {ready && slot != null && (
        <g transform="translate(413 654)">
          <g
            className="dispensed"
            style={{
              '--from-x': cells[slot][0] - 413 + 'px',
              '--from-y': cells[slot][1] - 654 + 'px',
              '--from-size': 0.65,
            }}
          >
            <Cartridge app={app} />
          </g>
        </g>
      )}
      {ready && (
        <>
          <g className="burst" transform="translate(493 1203)">
            {Array.from({ length: 12 }, (_, i) => (
              <g key={i} transform={'rotate(' + i * 30 + ')'}>
                <path
                  className="sprinkle"
                  d="M0 -110v-59"
                  stroke={['#ffd535', '#ff6581', '#64ffd3', '#fff'][i % 4]}
                  strokeLinecap="round"
                  strokeWidth="28"
                />
              </g>
            ))}
          </g>
          {slot != null && (
            <rect
              className="chosen-slot"
              x={cells[slot][0] - 93}
              y={cells[slot][1] - 90}
              rx="43"
              width="185"
              height="181"
              stroke="white"
              strokeWidth="15"
              fill="#fff"
              fillOpacity=".25"
            />
          )}
        </>
      )}
      <circle
        className="button-light"
        cx="859"
        cy="816"
        r="53"
        fill="#ffbd5c"
        stroke="#fff3c4"
        strokeWidth="10"
      />
    </svg>
  )
}

export function Progress({ inbox, steps, prompt, web, t, started, minimize, session }) {
  const [playing, setPlaying] = useState(false)
  const elapsed = () => Math.floor((Date.now() - started) / 1000)
  const [seconds, tick] = useState(elapsed)
  useEffect(() => {
    const id = setInterval(() => tick(elapsed()), 1000)
    return () => clearInterval(id)
  }, [started])
  const step = inbox.step === 'discover' && !web ? 'plan' : inbox.step
  const sequence = ['discover', 'plan', 'lookup', 'design', 'repair', 'deliver'].filter(
    (k) =>
      (k !== 'discover' || web) &&
      (k !== 'lookup' || inbox.trace?.selected) &&
      (k !== 'repair' || inbox.repaired),
  )
  const current = sequence.indexOf(step)
  const captions = {
    discover: t('Find tools', '发现工具'),
    plan: t('Plan the app', '规划应用'),
    lookup: t('Fetch data', '获取数据'),
    design: t('Build the interface', '生成界面'),
    repair: t('Repair the interface', '修正界面'),
    deliver: t('Dispense the app', '取出应用'),
  }
  return (
    <div className="progress">
      {playing && step !== 'deliver' ? (
        <div className="vend-scene playing">
          <Rush t={t} session={session} exit={() => setPlaying(false)} />
        </div>
      ) : (
        <div className="vend-scene">
          <div className="cabinet" aria-hidden="true">
            <img src="/machine.png" alt="" draggable="false" />
            <Mechanism step={step} app={{ title: inbox.title, prompt }} />
            <svg className="rays" viewBox="0 0 1122 1402">
              {[
                [-30, 198],
                [1145, 902],
                [-105, 333],
              ].map(([x, y], i) => (
                <g
                  key={i}
                  transform={'translate(' + x + ' ' + y + ') scale(' + (i === 2 ? 0.9 : 1.8) + ')'}
                >
                  <path
                    d={star}
                    fill={i === 2 ? '#2861ff' : '#ffda35'}
                    stroke="#121212"
                    strokeWidth="8"
                    className="glint"
                    style={{ animationDelay: -i * 0.52 + 's' }}
                  />
                </g>
              ))}
            </svg>
          </div>
          {step !== 'deliver' && (
            <button className="rush-start" type="button" onClick={() => setPlaying(true)}>
              <Gamepad2 /> {t('Play Vend Rush', '玩出货小游戏')}
            </button>
          )}
        </div>
      )}
      <div className="order">
        <p className="order-request" title={prompt}>
          {prompt}
        </p>
        <div role="status" className="sr-status">
          {steps[step]}
        </div>
        {sequence.map((phase, i) => (
          <div
            key={phase}
            className={'stage ' + (i < current ? 'done' : i === current ? 'current' : 'later')}
            aria-current={i === current ? 'step' : undefined}
          >
            <b>{i < current ? <Check size={16} /> : i + 1}</b>
            <span>
              {i === current ? steps[phase].replace('…', '') : captions[phase]}
              {phase === 'lookup' && <small>{inbox.trace.selected}</small>}
            </span>
            {i === current && <span className="pulse" />}
          </div>
        ))}
        <div className="order-foot">
          <span>
            <Clock3 size={16} /> {String(Math.floor(seconds / 60)).padStart(2, '0')}:
            {String(seconds % 60).padStart(2, '0')}
          </span>
          <button onClick={minimize}>
            <Minus size={16} />
            {t('Minimize', '最小化')}
          </button>
        </div>
      </div>
    </div>
  )
}

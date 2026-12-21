import React, { useEffect, useRef, useState } from 'react'
import { Check, ChevronRight, Star, X, Gamepad2 } from 'lucide-react'
import { newRush, pickSlot } from './rush-game.js'
import './rush.css'

// Crop each cartridge from the same artwork as the game board.
function Tile({ id }) {
  return (
    <span
      className="rush-tile"
      aria-hidden="true"
      style={{
        backgroundPosition:
          13.9 + (id % 3) * 21.5 + '% ' + (26.8 + Math.floor(id / 3) * 20.6) + '%',
      }}
    />
  )
}

export function Rush({ t, session, exit }) {
  const [game, setGame] = useState(() => session.current ?? newRush())
  const board = useRef(null)
  const names = [
    t('Map', '地图'),
    t('Timer', '计时器'),
    t('Calculator', '计算器'),
    t('Heart', '爱心'),
    t('Music', '音乐'),
    t('Coffee', '咖啡'),
    t('Planet', '星球'),
    t('Check', '对勾'),
    t('Sun', '太阳'),
  ]
  const { order, index, taps, slot, miss, points, score, streak } = game
  function pick(id) {
    const next = pickSlot(game, id)
    session.current = next
    setGame(next)
  }
  useEffect(() => {
    // The preview dialog takes focus on mount. Move it to the board after it opens.
    const frame = requestAnimationFrame(() => board.current?.focus({ preventScroll: true }))
    return () => cancelAnimationFrame(frame)
  }, [])
  const feedback = miss
    ? t('Oops! Start from the first icon.', '点错啦，从第一个重新开始。')
    : points
      ? t('Order filled!', '出货成功！') + ' +' + points
      : t('Tap the icons in order', '按顺序点击货格')
  return (
    <section
      className="rush"
      aria-label={t('Vend Rush', '出货小能手')}
      ref={board}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || !/^[1-9]$/.test(e.key)) return
        e.preventDefault()
        pick(Number(e.key) - 1)
      }}
    >
      <div className="rush-ticket">
        <div className="rush-targets" aria-hidden="true">
          {order.map((id, i) => (
            <React.Fragment key={i}>
              {i > 0 && <ChevronRight size={15} />}
              <div className={i < index ? 'filled' : i === index ? 'target' : ''}>
                <Tile id={id} />
                {i < index && <Check />}
              </div>
            </React.Fragment>
          ))}
        </div>
        <div className="rush-score">
          <Star size={18} fill="#ffce25" />
          <strong>{String(score).padStart(3, '0')}</strong>
        </div>
      </div>
      <span className="sr-status" role="status">
        {feedback} · {t('Score', '得分')} {score} · {t('Next', '下一步')}{' '}
        {order
          .slice(index)
          .map((id) => names[id])
          .join(', ')}
      </span>
      <div className={'rush-tip ' + (miss ? 'wrong' : points ? 'win' : '')}>{feedback}</div>
      <div className="rush-board">
        <img src="/machine.png" alt="" draggable="false" />
        {names.map((name, id) => (
          <button
            type="button"
            key={id}
            aria-keyshortcuts={String(id + 1)}
            aria-label={name + ' (' + (id + 1) + ')'}
            className="rush-key"
            style={{
              left: 11.4 + (id % 3) * 17.95 + '%',
              top: 22.2 + Math.floor(id / 3) * 18.1 + '%',
            }}
            onClick={() => pick(id)}
          >
            <b aria-hidden="true">{id + 1}</b>
            {slot === id && (
              <span key={taps} className={miss ? 'bad' : 'hit'}>
                {miss ? <X /> : <Check />}
              </span>
            )}
          </button>
        ))}
        {points > 0 && (
          <div key={taps} className="rush-prize" aria-hidden="true">
            <Tile id={slot} /> +{points}
          </div>
        )}
        <span className="rush-lcd" title={t('Next order multiplier', '下一单得分倍数')}>
          ×{Math.min(5, streak + 1)}
        </span>
      </div>
      <div className="rush-controls">
        <span>
          <Gamepad2 size={19} />
          {t('Tap or press 1–9', '点货格或按 1–9')}
        </span>
        {exit && (
          <button type="button" onClick={exit}>
            {t('Back to build', '返回进度')}
          </button>
        )}
      </div>
    </section>
  )
}

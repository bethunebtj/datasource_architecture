import { useEffect, useRef, useState } from 'react'
import { classicScript, freshWm, ingest, type WmState } from '../engine/watermarkEngine'
import type { Dict } from '../i18n/translations'

export function WatermarkWindowLab(props: {
  t: Dict
  onSelect: (id: string) => void
  onPayload: (payload: string) => void
}) {
  const { t, onSelect, onPayload } = props
  const [windowSec, setWindowSec] = useState(5)
  const [ooo, setOoo] = useState(2)
  const [state, setState] = useState<WmState>(() => freshWm(5, 2))
  const timer = useRef<number | null>(null)
  useEffect(() => {
    onPayload(JSON.stringify({ lab: 'watermark', windowSec, ooo, watermark: state.watermark, maxEventTime: state.maxEventTime, late: state.late.length, logs: state.logs.slice(-6) }))
  }, [onPayload, windowSec, ooo, state])

  useEffect(() => () => { if (timer.current) window.clearInterval(timer.current) }, [])

  function push(ts: number) {
    setState((s) => ingest(s, ts, windowSec, ooo))
    onSelect('window')
  }
  function reset() {
    if (timer.current) window.clearInterval(timer.current)
    setState(freshWm(windowSec, ooo))
  }
  function play() {
    reset()
    let i = 0
    timer.current = window.setInterval(() => {
      const ts = classicScript[i]
      setState((s) => ingest(s, ts, windowSec, ooo))
      i += 1
      if (i >= classicScript.length && timer.current) window.clearInterval(timer.current)
    }, 800)
  }
  const horizon = 15
  const x = (ts: number) => 40 + (ts / horizon) * 680

  return (
    <section className="flex-1 min-w-0 flex flex-col gap-3 p-3 overflow-auto">
      <div className="flex flex-wrap gap-2 items-center text-xs">
        <label>{t.windowSize}
          <select value={windowSec} onChange={(e) => { const v = Number(e.target.value); setWindowSec(v); setState(freshWm(v, ooo)) }} className="ml-1 bg-ink border border-line rounded px-1">
            <option value={5}>5s</option>
            <option value={10}>10s</option>
          </select>
        </label>
        <label>{t.ooo} {ooo}s
          <input type="range" min={0} max={5} value={ooo} onChange={(e) => { const v = Number(e.target.value); setOoo(v); setState(freshWm(windowSec, v)) }} className="ml-1 align-middle" />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="text-xs px-2 py-1 rounded border border-cyan text-cyan" onClick={() => push(state.clock + 1)}>{t.sendInOrder}</button>
        <button className="text-xs px-2 py-1 rounded border border-amber text-amber" onClick={() => push(state.maxEventTime + 4)}>{t.sendJump}</button>
        <button className="text-xs px-2 py-1 rounded border border-line" onClick={() => push(Math.max(0, state.maxEventTime - 2))}>{t.sendBackfill}</button>
        <button className="text-xs px-2 py-1 rounded border border-coral text-coral" onClick={() => push(Math.max(0, state.watermark - 1))}>{t.sendLate}</button>
        <button className="text-xs px-2 py-1 rounded bg-cyan text-ink" onClick={play}>{t.play}</button>
        <button className="text-xs px-2 py-1 rounded border border-line" onClick={reset}>{t.reset}</button>
      </div>
      <svg viewBox="0 0 760 90" className="w-full rounded border border-line bg-ink" onClick={() => onSelect('wm')}>
        <text x="8" y="16" fill="#9CA3AF" fontSize="10">{t.timeline}</text>
        <line x1="40" y1="48" x2="720" y2="48" stroke="#1F2937" />
        <line x1={x(state.maxEventTime)} y1="28" x2={x(state.maxEventTime)} y2="70" stroke="#F43F5E" />
        <line x1={x(Math.max(0, state.watermark))} y1="28" x2={x(Math.max(0, state.watermark))} y2="70" stroke="#38BDF8" />
        <text x={x(state.maxEventTime) + 4} y="24" fill="#F43F5E" fontSize="10">{t.maxTs} {state.maxEventTime}s</text>
        <text x={x(Math.max(0, state.watermark)) + 4} y="78" fill="#38BDF8" fontSize="10">{t.wm} {state.watermark}s</text>
      </svg>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
        {state.windows.map((w) => (
          <div key={w.start} className={`rounded border p-2 ${w.fired ? 'border-jade' : 'border-line'} bg-ink`} onClick={() => onSelect('window')}>
            <div className="text-xs text-gray-400">[{w.start}s, {w.end}s)</div>
            <div className="flex flex-wrap gap-1 my-1">
              {w.events.map((e) => <span key={e.id} className="text-[11px] px-1.5 py-0.5 rounded bg-panel border border-line">{e.ts}s</span>)}
            </div>
            {w.fired && <div className="text-jade text-xs font-semibold">{t.fired} count={w.result}</div>}
          </div>
        ))}
      </div>
      <div className="rounded border border-amber/40 bg-ink p-2">
        <div className="text-xs text-amber mb-1">{t.side}</div>
        <div className="flex flex-wrap gap-1">
          {state.late.length === 0 && <span className="text-xs text-gray-500">{t.empty}</span>}
          {state.late.map((e) => <span key={e.id} className="text-[11px] px-1.5 py-0.5 rounded bg-amber/10 border border-amber text-amber">{e.ts}s</span>)}
        </div>
      </div>
      <div className="rounded border border-line bg-ink p-2 mono text-[11px] max-h-36 overflow-auto">
        <div className="text-gray-500 mb-1">{t.logs}</div>
        {state.logs.map((line, i) => <div key={i}>{line}</div>)}
      </div>
    </section>
  )
}

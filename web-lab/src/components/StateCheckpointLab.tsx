import { useEffect, useState } from 'react'
import { applyDelta, emitBarrier, failAndRestore, freshState, hashSubtask, markFailed, type StateLab } from '../engine/stateCheckpointEngine'
import type { Dict } from '../i18n/translations'

const KEYS = [
  { key: 'user_A', delta: 10 },
  { key: 'user_B', delta: 25 },
  { key: 'user_C', delta: 5 },
  { key: 'user_A', delta: 15 },
]

export function StateCheckpointLab(props: {
  t: Dict
  onSelect: (id: string) => void
  onPayload: (payload: string) => void
}) {
  const { t, onSelect, onPayload } = props
  const [p, setP] = useState(2)
  const [lab, setLab] = useState<StateLab>(() => freshState(2))
  const [custom, setCustom] = useState('user_D')
  useEffect(() => {
    onPayload(JSON.stringify({ lab: 'state-checkpoint', parallelism: lab.parallelism, checkpoints: lab.checkpoints.length, tasks: lab.tasks.map((tk) => tk.state) }))
  }, [lab, onPayload])

  function inject(key: string, delta: number) {
    setLab((cur) => applyDelta(cur, key, delta))
    onSelect(`sub-${hashSubtask(key, p)}`)
  }

  return (
    <section className="flex-1 min-w-0 flex flex-col gap-3 p-3 overflow-auto">
      <div className="flex flex-wrap gap-2 items-center text-xs">
        <label>{t.subtasks}
          <select value={p} onChange={(e) => { const n = Number(e.target.value); setP(n); setLab(freshState(n)) }} className="ml-1 bg-ink border border-line rounded px-1">
            <option value={2}>2</option>
            <option value={3}>3</option>
          </select>
        </label>
        {KEYS.map((k) => (
          <button key={k.key + k.delta} className="px-2 py-1 rounded border border-cyan text-cyan" onClick={() => inject(k.key, k.delta)}>
            {k.key} (+{k.delta})
          </button>
        ))}
        <input value={custom} onChange={(e) => setCustom(e.target.value)} className="bg-ink border border-line rounded px-2 py-1" />
        <button className="px-2 py-1 rounded border border-line" onClick={() => inject(custom || 'user_D', 10)}>{t.inject}</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="text-xs px-2 py-1 rounded bg-amber text-ink" onClick={() => { setLab((cur) => emitBarrier(cur)); onSelect('barrier') }}>{t.barrier}</button>
        <button className="text-xs px-2 py-1 rounded border border-coral text-coral" onClick={() => setLab((cur) => markFailed(cur, 0))}>{t.failed}</button>
        <button className="text-xs px-2 py-1 rounded border border-jade text-jade" onClick={() => setLab((cur) => failAndRestore(cur))}>{t.fail}</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
        {lab.tasks.map((task) => (
          <div key={task.index} onClick={() => onSelect(`sub-${task.index}`)} className={`rounded border p-2 bg-ink ${task.failed ? 'border-coral' : 'border-line'}`}>
            <div className="text-xs text-cyan mb-1">SubTask [{task.index}]</div>
            <table className="w-full text-xs">
              <tbody>
                {Object.entries(task.state).map(([k, v]) => (
                  <tr key={k} className="border-t border-line">
                    <td className="py-1">{k}</td>
                    <td className="text-right text-jade">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="text-[10px] text-gray-500 mt-1">{task.history.slice(-3).map((h) => `${h.key}+${h.delta}=${h.next}`).join(' · ')}</div>
          </div>
        ))}
      </div>
      <div className="rounded border border-line bg-ink p-2">
        <div className="text-xs text-amber mb-1">{t.history}</div>
        {lab.checkpoints.length === 0 && <div className="text-xs text-gray-500">{t.empty}</div>}
        {lab.checkpoints.map((c) => (
          <div key={c.id} className="text-[11px] mono text-gray-300">Checkpoint #{c.id} {JSON.stringify(c.snapshot)}</div>
        ))}
      </div>
      <div className="rounded border border-line bg-ink p-2 mono text-[11px] max-h-36 overflow-auto">
        <div className="text-gray-500 mb-1">{t.logs}</div>
        {lab.logs.map((line, i) => <div key={i}>{line}</div>)}
      </div>
    </section>
  )
}

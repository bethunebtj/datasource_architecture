import { useEffect, useMemo, useState } from 'react'
import { buildGraph, countWords, type GraphModel } from '../engine/graphEngine'
import type { Dict } from '../i18n/translations'

export function GraphEvolutionLab(props: {
  t: Dict
  onSelect: (id: string) => void
  onPayload: (payload: string) => void
}) {
  const { t, onSelect, onPayload } = props
  const [stage, setStage] = useState<1 | 2 | 3 | 4>(2)
  const [parallelism, setParallelism] = useState(2)
  const [chaining, setChaining] = useState(true)
  const [text, setText] = useState('flink grok flink stream')
  const [bubbles, setBubbles] = useState<string[]>([])
  const [log, setLog] = useState<string[]>([])
  const [tab, setTab] = useState<'counts' | 'json'>('counts')
  const model = useMemo(() => buildGraph(stage, parallelism, chaining, text), [stage, parallelism, chaining, text])
  const counts = countWords(text)
  useEffect(() => {
    onPayload(explainPayload(model, chaining, parallelism, text))
  }, [model, chaining, parallelism, text, onPayload])

  function emit() {
    const words = text.toLowerCase().split(/\W+/).filter(Boolean)
    setBubbles(words)
    const stamp = new Date().toLocaleTimeString()
    setLog((prev) => [
      ...prev,
      `[${stamp}] [StreamGraphGenerator] built ${model.nodes.length} nodes`,
      chaining
        ? `[${stamp}] [StreamingJobGraphGenerator] Chained Source -> FlatMap into single JobVertex`
        : `[${stamp}] [StreamingJobGraphGenerator] chaining disabled, operators stay separate`,
      `[${stamp}] [ExecutionGraphBuilder] parallelism=${parallelism}`,
    ].slice(-12))
  }

  return (
    <section className="flex-1 min-w-0 flex flex-col gap-3 p-3 overflow-hidden">
      <div className="flex flex-wrap items-center gap-2">
        {[1, 2, 3, 4].map((s) => (
          <button key={s} onClick={() => { setStage(s as 1 | 2 | 3 | 4); onSelect(s === 3 ? 'chain' : s === 4 ? 'exec' : 'source') }}
            className={`text-xs px-2 py-1 rounded border ${stage === s ? 'border-coral text-coral' : 'border-line'}`}>
            {t.stage} {s}
          </button>
        ))}
        <button className="text-xs px-2 py-1 rounded border border-line" onClick={() => setStage((s) => (s === 4 ? 1 : ((s + 1) as 1 | 2 | 3 | 4)))}>{t.next}</button>
        <label className="text-xs text-gray-400 ml-2">{t.parallelism} {parallelism}
          <input type="range" min={1} max={4} value={parallelism} onChange={(e) => setParallelism(Number(e.target.value))} className="ml-2 align-middle" />
        </label>
        <button onClick={() => setChaining((v) => !v)} className={`text-xs px-2 py-1 rounded border ${chaining ? 'border-jade text-jade' : 'border-amber text-amber'}`}>
          {chaining ? t.chainingOn : t.chainingOff}
        </button>
      </div>
      <div className="flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} className="flex-1 bg-ink border border-line rounded px-2 py-1 text-sm" />
        <button onClick={emit} className="text-xs px-3 py-1 rounded bg-cyan text-ink font-medium">{t.emit}</button>
      </div>
      <div className="text-[11px] text-gray-500">
        threads {model.metrics.threads} · shuffle {model.metrics.shuffles} · vertices {model.metrics.vertices}
        {!chaining && <span className="text-amber ml-2">network hop between every operator</span>}
      </div>
      <GraphSvg model={model} bubbles={bubbles} onSelect={onSelect} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 min-h-0">
        <div className="rounded border border-line bg-ink p-2 overflow-auto max-h-40">
          <div className="flex gap-2 mb-1">
            <button className={`text-[11px] ${tab === 'counts' ? 'text-cyan' : 'text-gray-500'}`} onClick={() => setTab('counts')}>{t.counts}</button>
            <button className={`text-[11px] ${tab === 'json' ? 'text-cyan' : 'text-gray-500'}`} onClick={() => setTab('json')}>{t.plan}</button>
          </div>
          {tab === 'counts' ? (
            <div className="flex flex-wrap gap-1">{Object.entries(counts).map(([w, n]) => <span key={w} className="text-xs px-2 py-0.5 rounded bg-panel border border-line">{w}:{n}</span>)}</div>
          ) : (
            <pre className="mono text-[10px] text-gray-300">{model.planJson}</pre>
          )}
        </div>
        <div className="rounded border border-line bg-ink p-2 overflow-auto max-h-40 mono text-[11px] text-gray-300">
          <div className="text-gray-500 mb-1">{t.logs}</div>
          {log.map((line, i) => <div key={i}>{line}</div>)}
        </div>
      </div>
    </section>
  )
}

function GraphSvg(props: { model: GraphModel; bubbles: string[]; onSelect: (id: string) => void }) {
  const { model, bubbles, onSelect } = props
  const w = 760
  const h = 280
  const n = Math.max(model.nodes.length, 1)
  const pos = model.nodes.map((node, i) => ({
    ...node,
    x: 70 + (i % Math.min(n, 6)) * ((w - 120) / Math.max(Math.min(n, 6) - 1, 1)),
    y: 70 + Math.floor(i / 6) * 90,
  }))
  const byId = Object.fromEntries(pos.map((p) => [p.id, p]))
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full rounded-lg border border-line bg-ink">
      {model.edges.map((e, i) => {
        const a = byId[e.from]
        const b = byId[e.to]
        if (!a || !b) return null
        return (
          <g key={i}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={e.ship === 'HASH' ? '#F59E0B' : '#38BDF8'} strokeWidth={1.4} />
            <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 6} fill="#9CA3AF" fontSize="9">{e.ship}</text>
          </g>
        )
      })}
      {bubbles.map((word, i) => (
        <circle key={word + i} r="5" fill="#F43F5E" className="glow">
          <animate attributeName="cx" values={`${pos[0]?.x ?? 40};${pos[pos.length - 1]?.x ?? 700}`} dur="1.8s" begin={`${i * 0.25}s`} repeatCount="1" fill="freeze" />
          <animate attributeName="cy" values={`${pos[0]?.y ?? 80};${pos[pos.length - 1]?.y ?? 80}`} dur="1.8s" begin={`${i * 0.25}s`} repeatCount="1" fill="freeze" />
        </circle>
      ))}
      {pos.map((p) => (
        <g key={p.id} onClick={() => onSelect(p.id)} className="cursor-pointer">
          <rect x={p.x - 54} y={p.y - 16} width="108" height="32" rx="8" fill="#111827" stroke="#38BDF8" />
          <text x={p.x} y={p.y + 4} textAnchor="middle" fill="#E5E7EB" fontSize="10">{p.label}</text>
        </g>
      ))}
    </svg>
  )
}

function explainPayload(model: GraphModel, chaining: boolean, parallelism: number, text: string): string {
  return JSON.stringify({ lab: 'graph-evolution', stage: model.stage, chaining, parallelism, input: text, metrics: model.metrics, plan: model.planJson })
}

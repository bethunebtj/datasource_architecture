import { useState } from 'react'
import type { Dict } from '../i18n/translations'

export function GrokExplainModal(props: {
  t: Dict
  open: boolean
  payload: string
  onClose: () => void
}) {
  const { t, open, payload, onClose } = props
  const [tab, setTab] = useState<'preview' | 'live'>('preview')
  const [lang, setLang] = useState<'en' | 'zh'>('en')
  const [key, setKey] = useState(() => sessionStorage.getItem('xai-key') ?? '')
  const [model, setModel] = useState('grok-4')
  const [answer, setAnswer] = useState('')
  const [error, setError] = useState('')
  if (!open) return null
  const preview = buildPreview(payload)
  const curl = `curl https://api.x.ai/v1/chat/completions \\\n  -H "Authorization: Bearer $XAI_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"model":"${model}","messages":[{"role":"user","content":${JSON.stringify(payload.slice(0, 400))}}]}'`
  return (
    <div className="fixed inset-0 z-40 bg-black/60 flex justify-end" onClick={onClose}>
      <div className="w-full max-w-xl h-full bg-panel border-l border-line p-4 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3">
          <div className="font-semibold">{t.explain}</div>
          <button onClick={onClose} className="text-xs border border-line rounded px-2 py-1">{t.close}</button>
        </div>
        <div className="flex gap-2 mb-3">
          <button onClick={() => setTab('preview')} className={`text-xs px-2 py-1 rounded border ${tab === 'preview' ? 'border-cyan text-cyan' : 'border-line'}`}>{t.preview}</button>
          <button onClick={() => setTab('live')} className={`text-xs px-2 py-1 rounded border ${tab === 'live' ? 'border-coral text-coral' : 'border-line'}`}>{t.live}</button>
        </div>
        {tab === 'preview' ? (
          <div className="space-y-2 text-sm leading-relaxed text-gray-200">
            {preview.map((p) => <p key={p}>{p}</p>)}
            <pre className="mono text-[11px] bg-ink border border-line rounded p-2 overflow-x-auto">{payload}</pre>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-gray-400">{t.keyHint}</p>
            <input value={key} onChange={(e) => { setKey(e.target.value); sessionStorage.setItem('xai-key', e.target.value) }} placeholder="XAI_API_KEY" className="w-full bg-ink border border-line rounded px-2 py-1 text-sm" />
            <div className="flex gap-2">
              <button type="button" onClick={() => setLang('en')} className={`text-xs px-2 py-1 rounded border ${lang === 'en' ? 'border-cyan text-cyan' : 'border-line'}`}>en</button>
              <button type="button" onClick={() => setLang('zh')} className={`text-xs px-2 py-1 rounded border ${lang === 'zh' ? 'border-coral text-coral' : 'border-line'}`}>zh</button>
            </div>
            <input value={model} onChange={(e) => setModel(e.target.value)} className="w-full bg-ink border border-line rounded px-2 py-1 text-sm" />
            <button
              className="text-xs px-3 py-1.5 rounded bg-coral text-white"
              onClick={async () => {
                setError('')
                setAnswer('')
                try {
                  const prompt = `Analyze this Flink ExecutionPlan JSON. Reply in ${lang === 'zh' ? 'Chinese' : 'English'}. Three sections: (1) operator chaining (2) FORWARD vs HASH shuffle (3) Flink source entry points.\n${payload}`
                  const res = await fetch('https://api.x.ai/v1/chat/completions', {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
                    body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }] }),
                  })
                  if (!res.ok) throw new Error(await res.text())
                  const json = await res.json() as { choices?: { message?: { content?: string } }[] }
                  setAnswer(json.choices?.[0]?.message?.content ?? JSON.stringify(json))
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'request failed')
                }
              }}
            >
              {t.ask}
            </button>
            {answer && <pre className="mono text-xs whitespace-pre-wrap bg-ink border border-line rounded p-2">{answer}</pre>}
            {error && (
              <div className="text-xs text-amber space-y-2">
                <div>{t.cors}</div>
                <div className="text-red-300">{error}</div>
                <pre className="mono text-[11px] bg-ink border border-line rounded p-2 overflow-x-auto">{curl}</pre>
                <pre className="mono text-[11px] bg-ink border border-line rounded p-2">cd flink-interactive-lab && bash run-demo.sh wordcount --explain</pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function buildPreview(payload: string): string[] {
  const chaining = payload.includes('"chaining": true') || payload.includes('Chaining on')
  return [
    chaining
      ? 'Operator chaining is on: Source and FlatMap share one JobVertex, so there is no network shuffle between them. KeyBy still forces a HASH edge into Sum.'
      : 'Chaining is off: each operator is its own JobVertex. Expect one extra serialization and a task thread per operator.',
    'Parallelism expands the ExecutionGraph. FORWARD edges stay 1:1; the edge after KeyBy becomes a full HASH mesh.',
    'Source entry points: StreamExecutionEnvironment.execute -> StreamGraphGenerator -> StreamingJobGraphGenerator -> ExecutionGraphBuilder.',
    'Watermark rule in this lab: watermark = maxEventTime - maxOutOfOrderness. A window fires when watermark >= windowEnd. Later records for a fired window go to the side output.',
  ]
}

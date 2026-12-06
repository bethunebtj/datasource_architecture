import { useEffect, useMemo, useState } from 'react'
import { Navbar } from './components/Navbar'
import { ChapterSidebar } from './components/ChapterSidebar'
import { SourceInspectorDrawer } from './components/SourceInspectorDrawer'
import { GrokExplainModal } from './components/GrokExplainModal'
import { GraphEvolutionLab } from './components/GraphEvolutionLab'
import { WatermarkWindowLab } from './components/WatermarkWindowLab'
import { StateCheckpointLab } from './components/StateCheckpointLab'
import { dict, type Lang } from './i18n/translations'
import { chapters, type LabId } from './data/chapters'

function readLab(): LabId {
  const hash = window.location.hash
  if (hash.includes('watermark')) return 'watermark'
  if (hash.includes('state-checkpoint')) return 'state-checkpoint'
  return 'graph-evolution'
}

function readLang(): Lang {
  const q = new URLSearchParams(window.location.search).get('lang')
  if (q === 'en' || q === 'zh') return q
  const saved = localStorage.getItem('lab-lang')
  return saved === 'en' ? 'en' : 'zh'
}

export default function App() {
  const [lang, setLang] = useState<Lang>(readLang)
  const [lab, setLab] = useState<LabId>(readLab)
  const [chapterId, setChapterId] = useState('wordcount')
  const [nodeId, setNodeId] = useState('source')
  const [explain, setExplain] = useState(false)
  const [payload, setPayload] = useState('{}')
  const t = dict[lang]
  const chapter = useMemo(() => chapters.find((c) => c.id === chapterId) ?? chapters[0], [chapterId])

  useEffect(() => {
    const onHash = () => setLab(readLab())
    window.addEventListener('hashchange', onHash)
    if (!window.location.hash) window.location.hash = '#/lab/graph-evolution'
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  function go(next: LabId) {
    const hash = next === 'watermark' ? '#/lab/watermark' : next === 'state-checkpoint' ? '#/lab/state-checkpoint' : '#/lab/graph-evolution'
    window.location.hash = hash
    setLab(next)
  }

  return (
    <div className="h-full flex flex-col bg-ink text-gray-100">
      <Navbar
        t={t}
        lang={lang}
        lab={lab}
        onLang={() => {
          const next = lang === 'zh' ? 'en' : 'zh'
          setLang(next)
          localStorage.setItem('lab-lang', next)
        }}
        onExplain={() => setExplain(true)}
        onLab={go}
      />
      <div className="flex-1 min-h-0 flex flex-col md:flex-row">
        <ChapterSidebar
          t={t}
          lang={lang}
          lab={lab}
          onPick={(next, id) => {
            setChapterId(id)
            go(next)
          }}
        />
        <main className="flex-1 min-w-0 flex flex-col">
          <div className="px-3 pt-2 text-[11px] text-gray-500">
            {lang === 'zh' ? chapter.titleZh : chapter.titleEn}
          </div>
          {lab === 'graph-evolution' && <GraphEvolutionLab t={t} onSelect={setNodeId} onPayload={setPayload} />}
          {lab === 'watermark' && <WatermarkWindowLab t={t} onSelect={setNodeId} onPayload={setPayload} />}
          {lab === 'state-checkpoint' && <StateCheckpointLab t={t} onSelect={setNodeId} onPayload={setPayload} />}
        </main>
        <SourceInspectorDrawer t={t} lang={lang} lab={lab} nodeId={nodeId} chapterId={chapter.id} />
      </div>
      <GrokExplainModal t={t} open={explain} payload={payload} onClose={() => setExplain(false)} />
    </div>
  )
}

import { useState } from 'react'
import { chapters, type LabId } from '../data/chapters'
import type { Dict, Lang } from '../i18n/translations'

export function ChapterSidebar(props: {
  t: Dict
  lang: Lang
  lab: LabId
  onPick: (lab: LabId, chapterId: string) => void
}) {
  const { t, lang, lab, onPick } = props
  const [copied, setCopied] = useState(false)
  const cmd = 'cd flink-interactive-lab && bash run-demo.sh wordcount'
  return (
    <aside className="w-full md:w-[260px] shrink-0 border-r border-line bg-panel/60 overflow-y-auto p-3 flex flex-col gap-2">
      <div className="text-xs uppercase tracking-wider text-gray-500 px-1">{t.chapters}</div>
      {chapters.map((c) => (
        <button
          key={c.id}
          onClick={() => onPick(c.lab, c.id)}
          className={`text-left rounded-lg border px-2.5 py-2 hover:border-cyan/60 ${c.lab === lab ? 'border-cyan/40 bg-cyan/5' : 'border-line'}`}
        >
          <div className="text-[11px] text-amber mb-0.5">{lang === 'zh' ? c.badgeZh : c.badgeEn}</div>
          <div className="text-xs leading-snug text-gray-200">{lang === 'zh' ? c.titleZh : c.titleEn}</div>
        </button>
      ))}
      <div className="mt-auto rounded-lg border border-line p-2.5 bg-ink">
        <div className="text-xs text-gray-400 mb-1">{t.local}</div>
        <pre className="mono text-[10px] text-cyan whitespace-pre-wrap">{cmd}</pre>
        <button
          className="mt-2 text-[11px] px-2 py-1 rounded border border-line hover:border-cyan"
          onClick={() => {
            void navigator.clipboard.writeText(cmd)
            setCopied(true)
            setTimeout(() => setCopied(false), 1200)
          }}
        >
          {copied ? t.copied : t.copy}
        </button>
      </div>
    </aside>
  )
}

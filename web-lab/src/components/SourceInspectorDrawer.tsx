import { chapterUrl, chapters, type LabId } from '../data/chapters'
import { snippetFor } from '../data/sourceSnippets'
import type { Dict, Lang } from '../i18n/translations'

export function SourceInspectorDrawer(props: {
  t: Dict
  lang: Lang
  lab: LabId
  nodeId: string
  chapterId: string
}) {
  const { t, lang, lab, nodeId, chapterId } = props
  const snip = snippetFor(nodeId || lab)
  const chapter = chapters.find((c) => c.id === chapterId) ?? chapters.find((c) => c.lab === lab)!
  return (
    <aside className="w-full lg:w-[360px] shrink-0 border-l border-line bg-panel/70 overflow-y-auto p-3 flex flex-col gap-3">
      <div className="text-xs uppercase tracking-wider text-gray-500">{t.inspector}</div>
      <div className="rounded-lg border border-line p-3 bg-ink">
        <div className="text-[11px] text-gray-500">{t.classLabel}</div>
        <div className="text-sm text-cyan">{snip.className}</div>
        <div className="text-[11px] text-gray-500 mt-2">{t.methodLabel}</div>
        <div className="text-sm">{snip.method}</div>
      </div>
      <pre className="mono text-[11px] leading-relaxed rounded-lg border border-line bg-ink p-3 overflow-x-auto text-gray-200">{snip.code}</pre>
      <a className="text-xs text-coral hover:underline" href={chapterUrl(chapter.anchor)} target="_blank" rel="noreferrer">
        {t.jumpDoc}
      </a>
      <div className="text-[11px] text-gray-500">{lang === 'zh' ? chapter.titleZh : chapter.titleEn}</div>
      <a className="text-xs text-cyan hover:underline" href={snip.flinkUrl} target="_blank" rel="noreferrer">
        {t.jumpFlink}
      </a>
    </aside>
  )
}

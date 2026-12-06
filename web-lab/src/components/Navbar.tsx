import { Github } from 'lucide-react'
import type { Dict, Lang } from '../i18n/translations'
import type { LabId } from '../data/chapters'
import { labMeta } from '../data/chapters'

export function Navbar(props: {
  t: Dict
  lang: Lang
  lab: LabId
  onLang: () => void
  onExplain: () => void
  onLab: (lab: LabId) => void
}) {
  const { t, lab, onLang, onExplain, onLab } = props
  const tabs: LabId[] = ['graph-evolution', 'watermark', 'state-checkpoint']
  const labels = [t.lab1, t.lab2, t.lab3]
  return (
    <header className="h-14 shrink-0 border-b border-line bg-panel/90 backdrop-blur flex items-center gap-3 px-4">
      <div className="font-semibold tracking-tight text-sm md:text-base">{t.studio}</div>
      <span className="hidden md:inline text-xs rounded-full border border-coral/40 text-coral px-2 py-0.5">{t.stars}</span>
      <nav className="ml-2 flex gap-1 overflow-x-auto">
        {tabs.map((id, i) => (
          <button
            key={id}
            onClick={() => onLab(id)}
            className={`text-xs px-2.5 py-1 rounded-md border ${lab === id ? 'border-cyan text-cyan bg-cyan/10' : 'border-transparent text-gray-400 hover:text-white'}`}
          >
            {labels[i]}
          </button>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-2">
        <button onClick={onLang} className="text-xs px-2 py-1 rounded border border-line hover:border-cyan">{t.lang}</button>
        <button onClick={onExplain} className="text-xs px-2.5 py-1 rounded bg-coral text-white hover:bg-coral/80">{t.explain}</button>
        <a className="text-gray-300 hover:text-white" href="https://github.com/bethunebtj/datasource_architecture" target="_blank" rel="noreferrer" aria-label={t.github}>
          <Github size={16} />
        </a>
      </div>
      <span className="sr-only">{labMeta[lab].hash}</span>
    </header>
  )
}

export type Op = { id: string; label: string; kind: 'source' | 'flatmap' | 'keyby' | 'sum' | 'sink' }

export type Edge = { from: string; to: string; ship: 'FORWARD' | 'HASH' }

export type GraphModel = {
  stage: 1 | 2 | 3 | 4
  nodes: { id: string; label: string; group?: string }[]
  edges: Edge[]
  chainBoxes: string[][]
  metrics: { threads: number; shuffles: number; vertices: number }
  planJson: string
}

const OPS: Op[] = [
  { id: 'source', label: 'Source', kind: 'source' },
  { id: 'flatmap', label: 'FlatMap', kind: 'flatmap' },
  { id: 'keyby', label: 'KeyBy', kind: 'keyby' },
  { id: 'sum', label: 'Sum', kind: 'sum' },
  { id: 'sink', label: 'Sink', kind: 'sink' },
]

export function tokenize(text: string): string[] {
  return text.toLowerCase().split(/\W+/).filter(Boolean)
}

export function countWords(text: string): Record<string, number> {
  const out: Record<string, number> = {}
  for (const token of tokenize(text)) out[token] = (out[token] ?? 0) + 1
  return out
}

export function buildGraph(stage: 1 | 2 | 3 | 4, parallelism: number, chaining: boolean, text: string): GraphModel {
  const p = Math.max(1, Math.min(4, parallelism))
  if (stage === 1) {
    return {
      stage,
      nodes: OPS.map((op) => ({ id: op.id, label: op.label })),
      edges: [
        { from: 'source', to: 'flatmap', ship: 'FORWARD' },
        { from: 'flatmap', to: 'keyby', ship: 'FORWARD' },
        { from: 'keyby', to: 'sum', ship: 'HASH' },
        { from: 'sum', to: 'sink', ship: 'FORWARD' },
      ],
      chainBoxes: [],
      metrics: { threads: 0, shuffles: 1, vertices: OPS.length },
      planJson: JSON.stringify({ transformations: OPS.map((o) => o.label), input: text }, null, 2),
    }
  }
  if (stage === 2) {
    return {
      stage,
      nodes: OPS.map((op) => ({ id: op.id, label: `StreamNode:${op.label}` })),
      edges: [
        { from: 'source', to: 'flatmap', ship: 'FORWARD' },
        { from: 'flatmap', to: 'keyby', ship: 'FORWARD' },
        { from: 'keyby', to: 'sum', ship: 'HASH' },
        { from: 'sum', to: 'sink', ship: 'FORWARD' },
      ],
      chainBoxes: [],
      metrics: { threads: OPS.length, shuffles: 1, vertices: OPS.length },
      planJson: JSON.stringify({
        nodes: OPS.map((o, i) => ({ id: i + 1, type: o.label, parallelism: 1 })),
      }, null, 2),
    }
  }
  const chainBoxes = chaining ? [['source', 'flatmap'], ['sum', 'sink']] : []
  const vertices = chaining
    ? [
        { id: 'jv-src', label: 'JobVertex: Source->FlatMap' },
        { id: 'jv-sum', label: 'JobVertex: Sum->Sink' },
      ]
    : OPS.filter((o) => o.id !== 'keyby').map((o) => ({ id: o.id, label: `JobVertex:${o.label}` }))
  const edges: Edge[] = chaining
    ? [{ from: 'jv-src', to: 'jv-sum', ship: 'HASH' }]
    : [
        { from: 'source', to: 'flatmap', ship: 'FORWARD' },
        { from: 'flatmap', to: 'sum', ship: 'HASH' },
        { from: 'sum', to: 'sink', ship: 'FORWARD' },
      ]
  if (stage === 3) {
    return {
      stage,
      nodes: vertices,
      edges,
      chainBoxes,
      metrics: {
        threads: vertices.length,
        shuffles: 1,
        vertices: vertices.length,
      },
      planJson: JSON.stringify({
        jobVertices: vertices.map((v) => v.label),
        chaining,
      }, null, 2),
    }
  }
  const execNodes: { id: string; label: string; group?: string }[] = []
  const execEdges: Edge[] = []
  const groups = chaining
    ? [
        { id: 'src', label: 'Source->FlatMap', n: p },
        { id: 'sum', label: 'Sum->Sink', n: p },
      ]
    : [
        { id: 'source', label: 'Source', n: p },
        { id: 'flatmap', label: 'FlatMap', n: p },
        { id: 'sum', label: 'Sum', n: p },
        { id: 'sink', label: 'Sink', n: p },
      ]
  for (const g of groups) {
    for (let i = 0; i < g.n; i++) {
      execNodes.push({ id: `${g.id}-${i}`, label: `${g.label} [${i}]`, group: g.id })
    }
  }
  for (let i = 0; i < groups.length - 1; i++) {
    const a = groups[i]
    const b = groups[i + 1]
    const hash = chaining ? true : a.id === 'flatmap'
    for (let x = 0; x < a.n; x++) {
      if (hash) {
        for (let y = 0; y < b.n; y++) execEdges.push({ from: `${a.id}-${x}`, to: `${b.id}-${y}`, ship: 'HASH' })
      } else {
        execEdges.push({ from: `${a.id}-${x}`, to: `${b.id}-${x}`, ship: 'FORWARD' })
      }
    }
  }
  return {
    stage: 4,
    nodes: execNodes,
    edges: execEdges,
    chainBoxes: [],
    metrics: {
      threads: execNodes.length,
      shuffles: chaining ? p * p : p * p,
      vertices: groups.length,
    },
    planJson: JSON.stringify({
      parallelism: p,
      executionVertices: execNodes.map((n) => n.label),
      input: text,
      counts: countWords(text),
    }, null, 2),
  }
}

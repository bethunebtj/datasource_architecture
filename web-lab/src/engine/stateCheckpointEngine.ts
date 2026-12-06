export type KeyUpdate = { key: string; delta: number; next: number }
export type SubTask = { index: number; state: Record<string, number>; history: KeyUpdate[]; failed: boolean }
export type Checkpoint = { id: number; snapshot: Record<string, number>[] }
export type StateLab = {
  parallelism: number
  tasks: SubTask[]
  checkpoints: Checkpoint[]
  logs: string[]
  nextCkpt: number
}

export function hashSubtask(key: string, parallelism: number): number {
  let h = 0
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0
  return Math.abs(h) % parallelism
}

export function freshState(parallelism: number): StateLab {
  return {
    parallelism,
    tasks: Array.from({ length: parallelism }, (_, index) => ({ index, state: {}, history: [], failed: false })),
    checkpoints: [],
    logs: [],
    nextCkpt: 1,
  }
}

export function applyDelta(lab: StateLab, key: string, delta: number): StateLab {
  const idx = hashSubtask(key, lab.parallelism)
  const tasks = lab.tasks.map((t) => ({ ...t, state: { ...t.state }, history: [...t.history] }))
  const task = tasks[idx]
  if (task.failed) {
    return { ...lab, logs: [...lab.logs, `[StreamTask] subtask ${idx} is down, drop ${key}`].slice(-20) }
  }
  const next = (task.state[key] ?? 0) + delta
  task.state[key] = next
  task.history.push({ key, delta, next })
  const logs = [...lab.logs, `[KeyGroupStreamPartitioner] ${key} -> subtask[${idx}]`, `[ValueState.update] ${key}=${next}`]
  return { ...lab, tasks, logs: logs.slice(-20) }
}

export function emitBarrier(lab: StateLab): StateLab {
  const snapshot = lab.tasks.map((t) => ({ ...t.state }))
  const ckpt: Checkpoint = { id: lab.nextCkpt, snapshot }
  const logs = [
    ...lab.logs,
    `[CheckpointCoordinator.triggerCheckpoint] barrier #${ckpt.id}`,
    ...lab.tasks.map((t) => `[AbstractStreamOperator.snapshotState] subtask[${t.index}] keys=${Object.keys(t.state).length}`),
  ]
  return { ...lab, checkpoints: [...lab.checkpoints, ckpt], nextCkpt: lab.nextCkpt + 1, logs: logs.slice(-20) }
}

export function failAndRestore(lab: StateLab): StateLab {
  if (lab.checkpoints.length === 0) {
    return { ...lab, logs: [...lab.logs, '[CheckpointCoordinator] no checkpoint to restore'].slice(-20) }
  }
  const latest = lab.checkpoints[lab.checkpoints.length - 1]
  const tasks = lab.tasks.map((t, i) => ({
    ...t,
    failed: false,
    state: { ...latest.snapshot[i] },
    history: [...t.history, { key: '*restore*', delta: 0, next: 0 }],
  }))
  return {
    ...lab,
    tasks,
    logs: [...lab.logs, `[JobMaster] restore from checkpoint #${latest.id}`].slice(-20),
  }
}

export function markFailed(lab: StateLab, index: number): StateLab {
  const tasks = lab.tasks.map((t) => (t.index === index ? { ...t, failed: true, state: {} } : t))
  return { ...lab, tasks, logs: [...lab.logs, `[Task] subtask[${index}] FAILED, state cleared`].slice(-20) }
}

export type WmEvent = { id: number; key: string; ts: number; value: number }
export type WindowSlot = { start: number; end: number; events: WmEvent[]; fired: boolean; result: number }
export type WmState = {
  events: WmEvent[]
  maxEventTime: number
  watermark: number
  windows: WindowSlot[]
  late: WmEvent[]
  logs: string[]
  nextId: number
  clock: number
}

export function freshWm(windowSec: number, oooSec: number): WmState {
  return {
    events: [],
    maxEventTime: 0,
    watermark: -oooSec,
    windows: makeWindows(windowSec),
    late: [],
    logs: [],
    nextId: 1,
    clock: 0,
  }
}

function makeWindows(windowSec: number): WindowSlot[] {
  const slots: WindowSlot[] = []
  for (let s = 0; s < 15; s += windowSec) slots.push({ start: s, end: s + windowSec, events: [], fired: false, result: 0 })
  return slots
}

export function ingest(state: WmState, ts: number, _windowSec: number, oooSec: number, key = "a"): WmState {
  const event: WmEvent = { id: state.nextId, key, ts, value: 1 }
  const logs = [...state.logs]
  logs.push(`[BoundedOutOfOrdernessWatermarks.onEvent] eventTime=${ts}s key=${key}`)
  const maxEventTime = Math.max(state.maxEventTime, ts)
  const watermark = maxEventTime - oooSec
  logs.push(`[BoundedOutOfOrdernessWatermarks] watermark=${watermark}s  (max=${maxEventTime} - ooo=${oooSec})`)
  const windows = state.windows.map((w) => ({ ...w, events: [...w.events] }))
  const late = [...state.late]
  const slot = windows.find((w) => ts >= w.start && ts < w.end)
  if (!slot) {
    logs.push(`[WindowOperator] timestamp ${ts}s outside demo horizon, dropped`)
  } else if (slot.fired || ts <= state.watermark) {
    late.push(event)
    logs.push(`[WindowOperator.processElement] LATE sideOutput ts=${ts}s window=[${slot.start},${slot.end})`)
  } else {
    slot.events.push(event)
    logs.push(`[WindowOperator.processElement] assign window=[${slot.start},${slot.end})`)
  }
  for (const w of windows) {
    if (!w.fired && watermark >= w.end) {
      w.fired = true
      w.result = w.events.length
      logs.push(`[EventTimeTrigger.onEventTime] FIRE window=[${w.start},${w.end}) count=${w.result}`)
    }
  }
  return {
    events: [...state.events, event],
    maxEventTime,
    watermark,
    windows,
    late,
    logs: logs.slice(-24),
    nextId: state.nextId + 1,
    clock: Math.max(state.clock, ts),
  }
}

export const classicScript = [1, 3, 8, 4, 6, 2]

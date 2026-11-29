// 轮次/耗时/状态推导（WP-003）
import type { Entry, MessageEntry } from '../types/session'
import type { DerivedEntry, Status, Turn } from '../types/tree'

/**
 * 映射调用状态（需求 §5.8）。
 * - toolResult：isError ? error : success
 * - assistant：stopReason 含 abort/cancel ? cancelled : success
 * - 其余（user/system/元事件）：unknown
 */
export function deriveStatus(entry: Entry): Status {
  if (entry.type !== 'message') return 'unknown'
  const msg = (entry as MessageEntry).message
  if (!msg) return 'unknown'
  if (msg.role === 'toolResult') {
    return msg.isError ? 'error' : 'success'
  }
  if (msg.role === 'assistant') {
    const stopReason = msg.stopReason ?? ''
    return /abort|cancel/i.test(stopReason) ? 'cancelled' : 'success'
  }
  return 'unknown'
}

function toMillis(ts: string | null): number | null {
  if (!ts) return null
  const t = Date.parse(ts)
  return Number.isNaN(t) ? null : t
}

/**
 * 推导单条目耗时（需求 §5.6）：条目 timestamp − 父条目 timestamp（根为 0）。
 * 时间戳缺失/非法返回 null（显示 `—`）。
 */
export function deriveDuration(entry: Entry, parent: Entry | null): number | null {
  if (parent === null) return 0
  const t = toMillis(entry.timestamp)
  const p = toMillis(parent.timestamp)
  if (t === null || p === null) return null
  return t - p
}

/**
 * 推导轮次（需求 §5.7，简化规则）：按「user → assistant → toolResult」分段，
 * 以 user 消息为边界，元事件归入时间上最近的轮次。
 */
export function deriveTurns(entries: Entry[]): Turn[] {
  const turns: Turn[] = []
  let current: Entry[] = []

  const flush = (): void => {
    if (current.length === 0) return
    turns.push(makeTurn(current))
    current = []
  }

  for (const e of entries) {
    const isUserMessage =
      e.type === 'message' && (e as MessageEntry).message?.role === 'user'
    if (isUserMessage && current.length > 0) flush()
    current.push(e)
  }
  flush()

  return turns
}

function makeTurn(entries: Entry[]): Turn {
  const start = entries[0]
  const end = entries[entries.length - 1]
  const t0 = toMillis(start.timestamp)
  const t1 = toMillis(end.timestamp)
  return {
    startEntryId: start.id,
    endEntryId: end.id,
    entries,
    duration: t0 !== null && t1 !== null ? t1 - t0 : null,
  }
}

/**
 * 汇总派生字段（duration/turnId/status/depth），供视图层统一使用。
 */
export function deriveAll(entries: Entry[]): DerivedEntry[] {
  const byId = new Map<string, Entry>(entries.map((e) => [e.id, e]))
  const turns = deriveTurns(entries)
  const turnById = new Map<string, number>()
  turns.forEach((t, i) => t.entries.forEach((e) => turnById.set(e.id, i)))

  return entries.map((e) => {
    const parent = e.parentId !== null ? (byId.get(e.parentId) ?? null) : null
    return {
      entry: e,
      duration: deriveDuration(e, parent),
      turnId: turnById.get(e.id) ?? null,
      status: deriveStatus(e),
      depth: computeDepth(e, byId),
    }
  })
}

function computeDepth(e: Entry, byId: Map<string, Entry>): number {
  let depth = 0
  let cur: Entry = e
  const seen = new Set<string>()
  while (cur.parentId !== null && !seen.has(cur.id)) {
    seen.add(cur.id)
    const p = byId.get(cur.parentId)
    if (!p) break
    depth++
    cur = p
  }
  return depth
}

// 条目展示辅助（供时间线/树/明细复用）
import type { Entry, MessageEntry } from '../types/session'

/** 返回条目的展示类型：消息返回 role，其余返回 entry type。 */
export function roleOf(entry: Entry): string {
  if (entry.type === 'message') {
    return (entry as MessageEntry).message?.role ?? 'message'
  }
  return entry.type
}

/** 返回条目的摘要文本（消息取首个文本块，其余返回类型名）。 */
export function labelOf(entry: Entry): string {
  if (entry.type === 'message') {
    const msg = (entry as MessageEntry).message
    const content = msg?.content
    if (typeof content === 'string') return content.slice(0, 60)
    const block = content?.find((b) => b.type === 'text')
    if (block && block.type === 'text') return block.text.slice(0, 60)
    return msg?.role ?? 'message'
  }
  return entry.type
}

/** 将 ISO 时间戳解析为毫秒，非法返回 null。 */
export function toMillis(ts: string | null): number | null {
  if (!ts) return null
  const t = Date.parse(ts)
  return Number.isNaN(t) ? null : t
}

/** 毫秒时长的人类可读格式：ms / s / min。 */
export function formatMs(ms: number | null): string {
  if (ms === null) return '—'
  if (ms < 1000) return `${ms}ms`
  if (ms < 60000) return `${(ms / 1000).toFixed(2)}s`
  return `${(ms / 60000).toFixed(2)}min`
}

// 全文搜索（WP-010，F6.1）
import type { Entry, MessageEntry } from '../types/session'

export interface SearchHit {
  entryId: string
  snippet: string
}

function textOf(e: Entry): string {
  if (e.type === 'message') {
    const msg = (e as MessageEntry).message
    const content = msg?.content
    if (typeof content === 'string') return `${msg?.role ?? ''} ${content}`
    const parts: string[] = [msg?.role ?? '']
    for (const b of content ?? []) {
      if (b.type === 'text') parts.push(b.text)
      else if (b.type === 'thinking') parts.push(b.thinking)
      else if (b.type === 'toolCall') parts.push(`${b.name ?? ''} ${JSON.stringify(b.arguments ?? b.input ?? {})}`)
    }
    return parts.join(' ')
  }
  const m = e as Entry & Record<string, unknown>
  const extra = [m.summary, m.name, m.from, m.to, m.customType, m.content]
    .filter((v) => v != null)
    .map(String)
    .join(' ')
  return `${e.type} ${extra}`
}

/**
 * 全文搜索（消息文本、工具入参/输出、摘要），返回命中的条目与摘要。
 */
export function searchEntries(entries: Entry[], query: string): SearchHit[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  const hits: SearchHit[] = []
  for (const e of entries) {
    const text = textOf(e)
    if (text.toLowerCase().includes(q)) {
      hits.push({ entryId: e.id, snippet: text.slice(0, 100) })
    }
  }
  return hits
}

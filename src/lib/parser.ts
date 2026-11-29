// JSONL 解析引擎（WP-002）
import type { Entry, EntryType, ParseResult, SessionHeader } from '../types/session'

const ENTRY_TYPES: ReadonlySet<string> = new Set<EntryType>([
  'session',
  'message',
  'model_change',
  'thinking_level_change',
  'usage',
  'compaction',
  'context_edit',
  'branch_summary',
  'custom',
  'custom_message',
  'label',
  'session_info',
])

// v3 将 hookMessage 重命名为 custom，兼容旧文件中的旧类型名
const TYPE_ALIASES: ReadonlyMap<string, EntryType> = new Map([['hookMessage', 'custom']])

function normalizeType(type: unknown): EntryType | null {
  if (typeof type !== 'string') return null
  const alias = TYPE_ALIASES.get(type)
  if (alias) return alias
  return ENTRY_TYPES.has(type) ? (type as EntryType) : null
}

function parseHeader(record: Record<string, unknown>): SessionHeader {
  return {
    id: typeof record.id === 'string' ? record.id : String(record.id ?? ''),
    version: typeof record.version === 'string' ? record.version : undefined,
    timestamp: typeof record.timestamp === 'string' ? record.timestamp : undefined,
    cwd: typeof record.cwd === 'string' ? record.cwd : undefined,
    parentSession: typeof record.parentSession === 'string' ? record.parentSession : undefined,
  }
}

/**
 * 逐行解析 PI session JSONL 文件。
 * - 首行为 SessionHeader（type: 'session'，非树节点）
 * - 按 type 分派，损坏行/未知 type 容错跳过并计数（F1.3/NFR6）
 * - 兼容 v1/v2/v3（hookMessage → custom）
 * - onProgress 用于大文件解析进度提示（F1.7）
 */
export function parseJsonl(
  text: string,
  onProgress?: (progress: number) => void,
): ParseResult {
  const lines = text.split('\n')
  const total = lines.length || 1
  const entries: Entry[] = []
  const warnings: ParseResult['warnings'] = []
  let header: SessionHeader | null = null
  let skipped = 0

  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1
    const raw = lines[i].trim()
    if (raw === '') continue

    let record: unknown
    try {
      record = JSON.parse(raw)
    } catch {
      skipped++
      warnings.push({ line: lineNo, reason: 'JSON 解析失败' })
      continue
    }

    if (record === null || typeof record !== 'object' || Array.isArray(record)) {
      skipped++
      warnings.push({ line: lineNo, reason: '条目不是 JSON 对象' })
      continue
    }

    const obj = record as Record<string, unknown>

    if (obj.type === 'session') {
      header = parseHeader(obj)
      continue
    }

    const type = normalizeType(obj.type)
    if (type === null) {
      skipped++
      warnings.push({ line: lineNo, reason: `未知 type: ${String(obj.type)}` })
      continue
    }

    const entry: Entry = {
      ...obj,
      id: typeof obj.id === 'string' ? obj.id : String(obj.id ?? `line-${lineNo}`),
      parentId: obj.parentId == null ? null : String(obj.parentId),
      type,
      timestamp: typeof obj.timestamp === 'string' ? obj.timestamp : null,
    } as Entry

    entries.push(entry)
    onProgress?.((i + 1) / total)
  }

  return { entries, header, skipped, warnings }
}

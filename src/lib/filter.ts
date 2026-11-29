// 消息类型过滤（WP-007）
import type { Entry, EntryType, MessageEntry, MessageRole } from '../types/session'
import type { FilterState } from '../types/ui'

const CONVERSATION_ROLES: ReadonlySet<MessageRole> = new Set(['system', 'user', 'assistant'])

function hasToolCall(entry: Entry): boolean {
  if (entry.type !== 'message') return false
  const content = (entry as MessageEntry).message?.content
  if (typeof content === 'string') return false
  return content?.some((block) => block.type === 'toolCall') ?? false
}

function matchType(entry: Entry, types: Set<EntryType>): boolean {
  return types.size === 0 || types.has(entry.type)
}

function matchRole(entry: Entry, roles: Set<MessageRole>): boolean {
  if (roles.size === 0) return true
  if (entry.type !== 'message') return false
  const role = (entry as MessageEntry).message?.role
  return role !== undefined && roles.has(role)
}

/**
 * 按 type ∩ role 过滤条目（需求 F3），支持一键预设。
 * 过滤仅返回匹配条目；视图层负责保留分支结构上下文（F3.5）。
 */
export function applyFilter(entries: Entry[], filter: FilterState): Entry[] {
  const { types, roles, preset } = filter

  if (preset === 'conversation') {
    return entries.filter((e) => {
      if (e.type !== 'message') return false
      const role = (e as MessageEntry).message?.role
      return role !== undefined && CONVERSATION_ROLES.has(role)
    })
  }

  if (preset === 'tools') {
    return entries.filter((e) => {
      if (e.type !== 'message') return false
      return (e as MessageEntry).message?.role === 'toolResult' || hasToolCall(e)
    })
  }

  if (preset === 'meta') {
    return entries.filter((e) => e.type !== 'message')
  }

  return entries.filter((e) => matchType(e, types) && matchRole(e, roles))
}

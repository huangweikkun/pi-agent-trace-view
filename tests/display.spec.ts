import { describe, it, expect } from 'vitest'
import { roleOf, labelOf, toMillis } from '../src/lib/display'
import type { Entry, ContentBlock, MessageRole } from '../src/types/session'

function msgEntry(id: string, role: MessageRole, text?: string): Entry {
  const content: ContentBlock[] = text ? [{ type: 'text', text }] : []
  return { id, parentId: null, type: 'message', timestamp: null, message: { role, content } }
}

describe('roleOf', () => {
  it('消息返回 role', () => {
    expect(roleOf(msgEntry('a', 'user'))).toBe('user')
  })
  it('非消息返回 type', () => {
    expect(roleOf({ id: 'a', parentId: null, type: 'compaction', timestamp: null })).toBe('compaction')
  })
})

describe('labelOf', () => {
  it('消息取首个文本块', () => {
    expect(labelOf(msgEntry('a', 'user', '你好'))).toBe('你好')
  })
  it('无文本块返回 role', () => {
    expect(labelOf(msgEntry('a', 'toolResult'))).toBe('toolResult')
  })
  it('system 消息 content 为字符串时返回字符串', () => {
    const e: Entry = {
      id: 'sys',
      parentId: null,
      type: 'message',
      timestamp: null,
      message: { role: 'system', content: '你是助手' },
    }
    expect(labelOf(e)).toBe('你是助手')
  })
})

describe('toMillis', () => {
  it('解析 ISO 时间戳', () => {
    expect(toMillis('2026-01-01T00:00:00.000Z')).toBe(Date.parse('2026-01-01T00:00:00.000Z'))
  })
  it('空值返回 null', () => {
    expect(toMillis(null)).toBeNull()
  })
  it('非法返回 null', () => {
    expect(toMillis('not-a-date')).toBeNull()
  })
})

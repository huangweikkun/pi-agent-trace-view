import { describe, it, expect } from 'vitest'
import { searchEntries } from '../src/lib/search'
import type { Entry } from '../src/types/session'

function msg(id: string, role: 'user' | 'assistant', text: string): Entry {
  return {
    id,
    parentId: null,
    type: 'message',
    timestamp: null,
    message: { role, content: [{ type: 'text', text }] },
  }
}

const entries: Entry[] = [
  msg('u1', 'user', '帮我修复登录 bug'),
  msg('a1', 'assistant', '好的，我来处理'),
  { id: 'c1', parentId: 'a1', type: 'compaction', timestamp: null, summary: '压缩了早期上下文' },
]

describe('searchEntries', () => {
  it('匹配消息文本', () => {
    expect(searchEntries(entries, '登录').map((h) => h.entryId)).toEqual(['u1'])
  })

  it('匹配元事件摘要', () => {
    expect(searchEntries(entries, '压缩').map((h) => h.entryId)).toEqual(['c1'])
  })

  it('大小写不敏感', () => {
    expect(searchEntries(entries, 'BUG').map((h) => h.entryId)).toEqual(['u1'])
  })

  it('空查询返回空数组', () => {
    expect(searchEntries(entries, '')).toEqual([])
    expect(searchEntries(entries, '   ')).toEqual([])
  })

  it('匹配 system 字符串 content', () => {
    const e: Entry = {
      id: 'sys',
      parentId: null,
      type: 'message',
      timestamp: null,
      message: { role: 'system', content: '系统提示词' },
    }
    expect(searchEntries([e], '提示词').map((h) => h.entryId)).toEqual(['sys'])
  })
})

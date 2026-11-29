import { describe, it, expect } from 'vitest'
import { applyFilter } from '../src/lib/filter'
import type { Entry, EntryType, MessageRole, ContentBlock } from '../src/types/session'
import type { FilterPreset, FilterState } from '../src/types/ui'

function msgEntry(id: string, role: MessageRole, withToolCall = false): Entry {
  const content: ContentBlock[] = withToolCall
    ? [{ type: 'toolCall', id: 'tc', name: 'x', input: {} }]
    : [{ type: 'text', text: 'hi' }]
  return { id, parentId: null, type: 'message', timestamp: null, message: { role, content } }
}

function metaEntry(id: string, type: EntryType): Entry {
  return { id, parentId: null, type, timestamp: null }
}

function state(
  preset: FilterPreset,
  types: EntryType[] = [],
  roles: MessageRole[] = [],
): FilterState {
  return { preset, types: new Set(types), roles: new Set(roles) }
}

const entries: Entry[] = [
  msgEntry('u1', 'user'),
  msgEntry('a1', 'assistant'),
  msgEntry('a2', 'assistant', true),
  msgEntry('t1', 'toolResult'),
  metaEntry('m1', 'model_change'),
  metaEntry('c1', 'compaction'),
]

describe('applyFilter', () => {
  it('all 返回全部', () => {
    expect(applyFilter(entries, state('all'))).toHaveLength(6)
  })

  it('conversation 仅对话（system/user/assistant）', () => {
    const ids = applyFilter(entries, state('conversation')).map((e) => e.id)
    expect(ids).toEqual(['u1', 'a1', 'a2'])
  })

  it('tools 仅工具（toolResult + 含 toolCall 的 assistant）', () => {
    const ids = applyFilter(entries, state('tools')).map((e) => e.id)
    expect(ids).toEqual(['a2', 't1'])
  })

  it('meta 仅元事件（非 message）', () => {
    const ids = applyFilter(entries, state('meta')).map((e) => e.id)
    expect(ids).toEqual(['m1', 'c1'])
  })

  it('按 type 过滤', () => {
    const ids = applyFilter(entries, state('all', ['compaction'])).map((e) => e.id)
    expect(ids).toEqual(['c1'])
  })

  it('按 role 过滤', () => {
    const ids = applyFilter(entries, state('all', [], ['toolResult'])).map((e) => e.id)
    expect(ids).toEqual(['t1'])
  })

  it('type ∩ role 组合过滤', () => {
    const ids = applyFilter(entries, state('all', ['message'], ['user'])).map((e) => e.id)
    expect(ids).toEqual(['u1'])
  })
})

import { describe, it, expect } from 'vitest'
import { deriveStatus, deriveDuration, deriveTurns, deriveAll } from '../src/lib/derive'
import type { Entry } from '../src/types/session'

function msg(id: string, role: string, parentId: string | null = null, extra: Record<string, unknown> = {}): Entry {
  return {
    id,
    parentId,
    type: 'message',
    timestamp: '2026-01-01T00:00:00.000Z',
    message: { role, content: [], ...extra },
  } as Entry
}

describe('deriveStatus', () => {
  it('toolResult isError=true → error', () => {
    expect(deriveStatus(msg('a', 'toolResult', null, { isError: true }))).toBe('error')
  })
  it('toolResult isError=false → success', () => {
    expect(deriveStatus(msg('a', 'toolResult', null, { isError: false }))).toBe('success')
  })
  it('assistant stopReason 含 cancel → cancelled', () => {
    expect(deriveStatus(msg('a', 'assistant', null, { stopReason: 'cancel' }))).toBe('cancelled')
  })
  it('assistant 正常 → success', () => {
    expect(deriveStatus(msg('a', 'assistant'))).toBe('success')
  })
  it('user → unknown', () => {
    expect(deriveStatus(msg('a', 'user'))).toBe('unknown')
  })
})

describe('deriveDuration', () => {
  const parent = msg('p', 'user', null)
  it('根条目耗时为 0', () => {
    expect(deriveDuration(parent, null)).toBe(0)
  })
  it('耗时 = 条目 timestamp − 父 timestamp', () => {
    const child = { ...msg('c', 'assistant', 'p'), timestamp: '2026-01-01T00:00:03.000Z' }
    const p = { ...parent, timestamp: '2026-01-01T00:00:01.000Z' }
    expect(deriveDuration(child, p)).toBe(2000)
  })
  it('时间戳缺失返回 null', () => {
    const child = { ...msg('c', 'assistant', 'p'), timestamp: null }
    expect(deriveDuration(child, parent)).toBeNull()
  })
})

describe('deriveTurns', () => {
  it('按 user 消息分段为多轮', () => {
    const entries: Entry[] = [
      msg('u1', 'user'),
      msg('a1', 'assistant', 'u1'),
      msg('t1', 'toolResult', 'a1'),
      msg('u2', 'user', 't1'),
      msg('a2', 'assistant', 'u2'),
    ]
    const turns = deriveTurns(entries)
    expect(turns).toHaveLength(2)
    expect(turns[0].startEntryId).toBe('u1')
    expect(turns[0].endEntryId).toBe('t1')
    expect(turns[1].startEntryId).toBe('u2')
  })
})

describe('deriveAll', () => {
  it('汇总 turnId/status/depth/duration', () => {
    const entries: Entry[] = [
      { ...msg('u1', 'user'), timestamp: '2026-01-01T00:00:01.000Z' },
      { ...msg('a1', 'assistant', 'u1'), timestamp: '2026-01-01T00:00:02.000Z' },
      { ...msg('u2', 'user', 'a1'), timestamp: '2026-01-01T00:00:03.000Z' },
    ]
    const result = deriveAll(entries)
    expect(result).toHaveLength(3)
    expect(result[0].depth).toBe(0)
    expect(result[1].depth).toBe(1)
    expect(result[0].turnId).toBe(0)
    expect(result[1].turnId).toBe(0)
    expect(result[2].turnId).toBe(1)
    expect(result[1].duration).toBe(1000)
    expect(result[1].status).toBe('success')
  })
})

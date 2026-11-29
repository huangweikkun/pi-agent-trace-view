import { describe, it, expect } from 'vitest'
import { computeUsageSummary } from '../src/lib/usage'
import type { Entry, MessageRole } from '../src/types/session'

function msgWithUsage(id: string, role: MessageRole, model: string, usage: { totalTokens?: number; cost?: number }): Entry {
  return {
    id,
    parentId: null,
    type: 'message',
    timestamp: null,
    message: { role, content: [], model, usage },
  }
}

function usageEntry(id: string, usage: { totalTokens?: number; cost?: number }): Entry {
  return { id, parentId: null, type: 'usage', timestamp: null, usage }
}

describe('computeUsageSummary', () => {
  it('汇总 token 与成本（usage 条目 + assistant 内嵌 usage）', () => {
    const entries: Entry[] = [
      msgWithUsage('m1', 'assistant', 'gpt-4', { totalTokens: 100, cost: 0.5 }),
      usageEntry('u1', { totalTokens: 50, cost: 0.2 }),
      msgWithUsage('m2', 'assistant', 'claude', { totalTokens: 200, cost: 0.8 }),
    ]
    const s = computeUsageSummary(entries)
    expect(s.totalTokens).toBe(350)
    expect(s.totalCost).toBe(1.5)
  })

  it('按 model 分组', () => {
    const entries: Entry[] = [
      msgWithUsage('m1', 'assistant', 'gpt-4', { totalTokens: 100, cost: 0.5 }),
      msgWithUsage('m2', 'assistant', 'gpt-4', { totalTokens: 50, cost: 0.1 }),
    ]
    const s = computeUsageSummary(entries)
    expect(s.byModel.get('gpt-4')).toEqual({ tokens: 150, cost: 0.6 })
  })

  it('成本缺失时按 0 处理不报错', () => {
    const entries: Entry[] = [
      msgWithUsage('m1', 'assistant', 'gpt-4', { totalTokens: 100 }),
    ]
    const s = computeUsageSummary(entries)
    expect(s.totalTokens).toBe(100)
    expect(s.totalCost).toBe(0)
  })

  it('无 usage 时返回 0', () => {
    const s = computeUsageSummary([msgWithUsage('m1', 'user', 'x', {})])
    expect(s.totalTokens).toBe(0)
    expect(s.totalCost).toBe(0)
  })

  it('cost 为分项对象时取 total', () => {
    const entries: Entry[] = [
      {
        id: 'm1',
        parentId: null,
        type: 'message',
        timestamp: null,
        message: {
          role: 'assistant',
          content: [],
          model: 'gpt-4',
          usage: { totalTokens: 100, cost: { input: 0.1, output: 0.4, total: 0.5 } },
        },
      },
    ]
    const s = computeUsageSummary(entries)
    expect(s.totalTokens).toBe(100)
    expect(s.totalCost).toBe(0.5)
  })
})

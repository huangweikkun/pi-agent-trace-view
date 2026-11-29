import { describe, it, expect } from 'vitest'
import { buildTraceSteps, stepColor } from '../src/lib/trace'
import type { DerivedEntry, Status } from '../src/types/tree'
import type { Entry, ContentBlock, MessageRole } from '../src/types/session'

function derived(entry: Entry, duration: number | null, turnId: number | null = 0): DerivedEntry {
  return { entry, duration, turnId, status: 'success', depth: 0 }
}

function msgEntry(
  id: string,
  role: MessageRole,
  content: ContentBlock[] | string,
  extra: Record<string, unknown> = {},
): Entry {
  return {
    id,
    parentId: null,
    type: 'message',
    timestamp: '2026-01-01T00:00:00.000Z',
    message: { role, content, ...extra },
  }
}

describe('buildTraceSteps 步骤拆解', () => {
  it('多块 assistant 消息拆成多步，块级耗时留空避免误读', () => {
    const e = msgEntry('a1', 'assistant', [
      { type: 'thinking', thinking: '想一想' },
      { type: 'toolCall', id: 'tc1', name: 'bash', arguments: { cmd: 'ls' } },
      { type: 'text', text: '完成' },
    ])
    const steps = buildTraceSteps([derived(e, 3000)])
    expect(steps.map((s) => s.kind)).toEqual(['thinking', 'toolCall', 'text'])
    // 整条消息耗时无法拆分到单个块
    expect(steps.every((s) => s.duration === null)).toBe(true)
    // 但条目耗时在每个步骤上都可查（概览条据此画宽度）
    expect(steps.every((s) => s.entryDuration === 3000)).toBe(true)
  })

  it('单块消息把消息耗时归因到该步骤', () => {
    const e = msgEntry('t1', 'toolResult', [{ type: 'text', text: 'ok' }])
    const steps = buildTraceSteps([derived(e, 800)])
    expect(steps).toHaveLength(1)
    expect(steps[0].duration).toBe(800)
    expect(steps[0].entryDuration).toBe(800)
  })

  it('system 字符串 content 单步渲染', () => {
    const e = msgEntry('s1', 'system', '你是助手')
    const steps = buildTraceSteps([derived(e, 0)])
    expect(steps).toHaveLength(1)
    expect(steps[0].kind).toBe('system')
    expect(steps[0].label).toBe('你是助手')
  })

  it('toolCall 标签包含工具名与首个入参', () => {
    const e = msgEntry('a1', 'assistant', [
      { type: 'toolCall', id: 'tc1', name: 'bash', arguments: { cmd: 'ls -la' } },
    ])
    const steps = buildTraceSteps([derived(e, 1000)])
    expect(steps[0].label).toBe('bash ("cmd": ls -la)')
  })

  it('invocationId 归属：assistant 自身，toolResult 继承，user 清空', () => {
    const entries: DerivedEntry[] = [
      derived(msgEntry('a1', 'assistant', [{ type: 'toolCall', id: 'tc1', name: 'bash' }]), 100),
      derived(msgEntry('t1', 'toolResult', [{ type: 'text', text: 'ok' }]), 200),
      derived(msgEntry('u1', 'user', [{ type: 'text', text: '继续' }]), 300),
    ]
    const steps = buildTraceSteps(entries)
    expect(steps[0].invocationId).toBe('a1')
    expect(steps[1].invocationId).toBe('a1')
    expect(steps[2].invocationId).toBeNull()
  })

  it('步骤序号全局递增', () => {
    const entries: DerivedEntry[] = [
      derived(msgEntry('a1', 'assistant', [
        { type: 'thinking', thinking: 'x' },
        { type: 'text', text: 'y' },
      ]), 100),
      derived(msgEntry('u1', 'user', [{ type: 'text', text: 'z' }]), 100),
    ]
    expect(buildTraceSteps(entries).map((s) => s.stepNo)).toEqual([1, 2, 3])
  })
})

describe('stepColor', () => {
  it('按类型着色', () => {
    expect(stepColor('thinking', 'success')).toBe('#8b5cf6')
    expect(stepColor('toolCall', 'success')).toBe('#f59e0b')
    expect(stepColor('user', 'unknown')).toBe('#3b82f6')
    expect(stepColor('meta', 'unknown')).toBe('#9ca3af')
  })

  it('错误/中止统一为红色', () => {
    const statuses: Status[] = ['error', 'cancelled']
    for (const st of statuses) {
      expect(stepColor('toolCall', st)).toBe('#ef4444')
      expect(stepColor('thinking', st)).toBe('#ef4444')
    }
  })
})

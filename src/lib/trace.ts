// 轨迹步骤拆解（供时序轨迹视图使用）
import type { MessageEntry } from '../types/session'
import type { DerivedEntry, Status } from '../types/tree'

export type StepKind =
  | 'thinking'
  | 'toolCall'
  | 'toolResult'
  | 'text'
  | 'meta'
  | 'system'
  | 'user'

export interface TraceStep {
  key: string
  entryId: string
  stepNo: number // 全局步骤序号（1 起）
  turnId: number | null
  invocationId: string | null // 所属 assistant 调用（Invocation 视图分组）
  status: Status
  kind: StepKind
  label: string
  timestamp: string | null
  duration: number | null // 可归因到「该步骤」的耗时；无法拆分时为 null
  entryDuration: number | null // 所属条目耗时（消息级），供概览条/明细展示
}

const KIND_COLORS: Record<StepKind, string> = {
  thinking: '#8b5cf6', // 紫：思考/推理
  toolCall: '#f59e0b', // 橙：工具调用
  toolResult: '#f59e0b', // 橙：工具结果
  text: '#8b5cf6', // 紫：assistant 文本
  meta: '#9ca3af', // 灰：元事件
  system: '#9ca3af', // 灰：system
  user: '#3b82f6', // 蓝：user
}

export function stepColor(kind: StepKind, status: Status): string {
  if (status === 'error' || status === 'cancelled') return '#ef4444'
  return KIND_COLORS[kind] ?? '#9ca3af'
}

function firstArg(args: unknown): string {
  if (args && typeof args === 'object') {
    const entries = Object.entries(args as Record<string, unknown>)
    if (entries.length > 0) {
      const [k, v] = entries[0]
      const s = typeof v === 'string' ? v : JSON.stringify(v)
      return ` ("${k}": ${s})`
    }
    return ' ()'
  }
  return ''
}

function kindOf(role: string | undefined): StepKind {
  if (role === 'system') return 'system'
  if (role === 'user') return 'user'
  if (role === 'toolResult') return 'toolResult'
  return 'text'
}

/**
 * 将派生的消息条目拆解为更细粒度的「轨迹步骤」：
 * assistant 消息的 thinking/toolCall/text 各为一步，toolResult 单独成步。
 * 同时标记所属轮次（turnId）与所属 assistant 调用（invocationId）。
 */
export function buildTraceSteps(derived: DerivedEntry[]): TraceStep[] {
  const steps: TraceStep[] = []
  let stepNo = 0
  let currentInvocation: string | null = null

  const push = (
    d: DerivedEntry,
    key: string,
    kind: StepKind,
    label: string,
    duration: number | null = null,
  ): void => {
    stepNo++
    steps.push({
      key,
      entryId: d.entry.id,
      stepNo,
      turnId: d.turnId,
      invocationId: currentInvocation,
      status: d.status,
      kind,
      label,
      timestamp: d.entry.timestamp,
      duration,
      entryDuration: d.duration,
    })
  }

  for (const d of derived) {
    const e = d.entry

    if (e.type === 'message') {
      const msg = (e as MessageEntry).message
      const role = msg?.role

      if (role === 'assistant') currentInvocation = e.id
      else if (role === 'user' || role === 'system') currentInvocation = null
      // toolResult 保持 currentInvocation（归属上一个 assistant 调用）

      const content = msg?.content
      if (typeof content === 'string') {
        push(d, e.id, kindOf(role), content || role || '', d.duration)
        continue
      }
      const blocks = content ?? []
      if (blocks.length === 0) {
        push(d, e.id, kindOf(role), role === 'toolResult' ? '(仅工具调用)' : (role ?? ''), d.duration)
        continue
      }
      // 块级耗时：仅单块消息可把整条消息耗时归因到该块；
      // 多块 assistant 消息无法拆分到单个 thinking/toolCall/text，标记 null 避免误读
      const blockDuration = blocks.length === 1 ? d.duration : null
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i]
        if (b.type === 'thinking') push(d, `${e.id}#${i}`, 'thinking', b.thinking, blockDuration)
        else if (b.type === 'toolCall')
          push(d, `${e.id}#${i}`, 'toolCall', `${b.name}${firstArg(b.arguments ?? b.input)}`, blockDuration)
        else if (b.type === 'text')
          push(d, `${e.id}#${i}`, role === 'toolResult' ? 'toolResult' : 'text', b.text, blockDuration)
      }
    } else {
      currentInvocation = null
      push(d, e.id, 'meta', e.type, d.duration)
    }
  }

  return steps
}

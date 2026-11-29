// 用量与成本汇总（WP-009）
import type { Entry, MessageEntry, Usage } from '../types/session'

export interface ModelUsage {
  tokens: number
  cost: number
}

export interface UsageSummary {
  totalTokens: number
  totalCost: number
  byModel: Map<string, ModelUsage>
}

function getUsage(entry: Entry): { usage: Usage; model: string } | null {
  if (entry.type === 'usage') {
    const usage = (entry as Entry & { usage?: Usage }).usage
    if (usage) return { usage, model: 'unknown' }
    return null
  }
  if (entry.type === 'message') {
    const msg = (entry as MessageEntry).message
    if (msg?.usage) return { usage: msg.usage, model: msg.model ?? 'unknown' }
  }
  return null
}

// cost 可能是数值，也可能是分项对象（含 total）
function costValue(cost: Usage['cost']): number {
  if (typeof cost === 'number') return cost
  if (cost && typeof cost === 'object' && typeof cost.total === 'number') return cost.total
  return 0
}

/**
 * 汇总整场会话的累计 token 与成本（需求 F5.2），按 provider/model 区分。
 * cost 缺失时按 0 处理，优雅降级。
 */
export function computeUsageSummary(entries: Entry[]): UsageSummary {
  const summary: UsageSummary = { totalTokens: 0, totalCost: 0, byModel: new Map() }

  for (const entry of entries) {
    const found = getUsage(entry)
    if (!found) continue
    const tokens = found.usage.totalTokens ?? 0
    const cost = costValue(found.usage.cost)
    summary.totalTokens += tokens
    summary.totalCost += cost

    const cur = summary.byModel.get(found.model) ?? { tokens: 0, cost: 0 }
    cur.tokens += tokens
    cur.cost += cost
    summary.byModel.set(found.model, cur)
  }

  return summary
}

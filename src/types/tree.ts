// 会话树与派生结构类型（需求 §3、§5.6/5.7/5.8）

import type { Entry } from './session'

// 调用状态（需求 §5.8）
export type Status = 'success' | 'error' | 'cancelled' | 'unknown'

// 会话树
export interface SessionTree {
  roots: string[]
  nodesById: Map<string, Entry>
  activeLeafId: string | null
}

// 分支（从根到某叶的路径）
export interface Branch {
  path: string[]
  entries: Entry[]
}

// 轮次（需求 §5.7 推导）
export interface Turn {
  startEntryId: string
  endEntryId: string
  entries: Entry[]
  duration: number | null
}

// 派生条目（为视图层提供统一字段）
export interface DerivedEntry {
  entry: Entry
  duration: number | null // 耗时，null 表示缺失/非法
  turnId: number | null
  status: Status
  depth: number
}

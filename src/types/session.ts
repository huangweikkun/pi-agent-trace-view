// PI Session File Format 类型定义（依据需求文档 §5）
// 12 种 Entry 类型 + SessionHeader + 消息角色与内容块

export type EntryType =
  | 'session'
  | 'message'
  | 'model_change'
  | 'thinking_level_change'
  | 'usage'
  | 'compaction'
  | 'context_edit'
  | 'branch_summary'
  | 'custom'
  | 'custom_message'
  | 'label'
  | 'session_info'

export type MessageRole = 'system' | 'user' | 'assistant' | 'toolResult'

// 内容块类型（需求 §5.4）
export type ContentBlock =
  | { type: 'text'; text: string }
  | { type: 'image'; [key: string]: unknown }
  | { type: 'thinking'; thinking: string }
  | {
      type: 'toolCall'
      id: string
      name: string
      arguments?: unknown // PI 实际字段名为 arguments
      input?: unknown
    }

// 会话条目基类
export interface Entry {
  id: string
  parentId: string | null
  type: EntryType
  timestamp: string | null // ISO 8601（可缺失/非法）
  [key: string]: unknown
}

// 首行 SessionHeader（type: 'session'，非树节点）
export interface SessionHeader {
  id: string
  version?: string
  timestamp?: string
  cwd?: string
  parentSession?: string
}

// 消息条目（type: 'message'）
export interface MessageEntry extends Entry {
  type: 'message'
  message: {
    role: MessageRole
    content: ContentBlock[] | string // system 消息 content 为字符串
    model?: string
    provider?: string
    api?: string
    usage?: Usage
    stopReason?: string
    thinkingLevel?: string
    toolCallId?: string // toolResult 关联对应 toolCall
    isError?: boolean // toolResult 是否错误
    timestamp?: number // Unix 毫秒
  }
}

// toolResult 消息（role: 'toolResult'）
export interface ToolResultEntry extends Entry {
  type: 'message'
  message: {
    role: 'toolResult'
    content: ContentBlock[] | string
    toolCallId?: string
    isError?: boolean
    timestamp?: number
  }
}

// usage 用量（需求 §5.1）
// cost 实际为分项对象（input/output/cacheRead/cacheWrite/total），total 为总成本
export interface Usage {
  input?: number
  output?: number
  cacheRead?: number
  cacheWrite?: number
  totalTokens?: number
  cost?: number | Record<string, number>
}

// 解析结果
export interface ParseResult {
  entries: Entry[]
  header: SessionHeader | null
  skipped: number
  warnings: ParseWarning[]
}

export interface ParseWarning {
  line: number
  reason: string
}

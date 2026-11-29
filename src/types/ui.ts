// UI 状态类型（主题、视图、过滤、导入状态）

import type { EntryType, MessageRole } from './session'

export type Theme = 'light' | 'dark'

export type ActiveView = 'timeline' | 'tree'

export type FilterPreset = 'all' | 'conversation' | 'tools' | 'meta'

export interface FilterState {
  types: Set<EntryType>
  roles: Set<MessageRole>
  preset: FilterPreset
}

export type ImportPhase = 'idle' | 'reading' | 'parsing' | 'done' | 'error'

export interface ImportState {
  fileName: string | null
  fileSize: number
  progress: number
  phase: ImportPhase
}

import { create } from 'zustand'
import type { EntryType, MessageRole } from '../types/session'
import type { FilterPreset, FilterState } from '../types/ui'

// 过滤 store：按 type/role 过滤 + 一键预设
export const useFilterStore = create<FilterState & {
  setTypes: (types: Set<EntryType>) => void
  setRoles: (roles: Set<MessageRole>) => void
  setPreset: (preset: FilterPreset) => void
}>((set) => ({
  types: new Set<EntryType>(),
  roles: new Set<MessageRole>(),
  preset: 'all',
  setTypes: (types) => set({ types }),
  setRoles: (roles) => set({ roles }),
  setPreset: (preset) => set({ preset }),
}))

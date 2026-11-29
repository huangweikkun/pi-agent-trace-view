import { create } from 'zustand'
import type { SessionHeader, ParseWarning } from '../types/session'
import type { SessionTree, DerivedEntry, Turn } from '../types/tree'

interface SessionState {
  header: SessionHeader | null
  tree: SessionTree | null
  turns: Turn[]
  derivedEntries: DerivedEntry[]
  selectedEntryId: string | null
  warnings: ParseWarning[]
  skipped: number
  setSession: (data: {
    header: SessionHeader | null
    tree: SessionTree
    turns: Turn[]
    derivedEntries: DerivedEntry[]
    warnings: ParseWarning[]
    skipped: number
  }) => void
  selectEntry: (id: string | null) => void
  backToLatestLeaf: () => void
}

// 会话数据 store：树、派生数据、选中节点（时间线/树/明细共享）
export const useSessionStore = create<SessionState>((set) => ({
  header: null,
  tree: null,
  turns: [],
  derivedEntries: [],
  selectedEntryId: null,
  warnings: [],
  skipped: 0,
  setSession: (data) => set(data),
  selectEntry: (id) => set({ selectedEntryId: id }),
  backToLatestLeaf: () =>
    set((s) => ({ selectedEntryId: s.tree?.activeLeafId ?? null })),
}))

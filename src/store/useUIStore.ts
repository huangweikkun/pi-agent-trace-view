import { create } from 'zustand'
import type { ActiveView, ImportState, Theme } from '../types/ui'

interface UIState {
  theme: Theme
  activeView: ActiveView
  importState: ImportState
  toggleTheme: () => void
  setActiveView: (view: ActiveView) => void
  setImportState: (state: ImportState) => void
}

// UI store：主题、当前视图、导入状态
export const useUIStore = create<UIState>((set) => ({
  theme: 'light',
  activeView: 'timeline',
  importState: { fileName: null, fileSize: 0, progress: 0, phase: 'idle' },
  toggleTheme: () => set((s) => ({ theme: s.theme === 'light' ? 'dark' : 'light' })),
  setActiveView: (view) => set({ activeView: view }),
  setImportState: (state) => set({ importState: state }),
}))

import { useEffect } from 'react'
import { useUIStore } from './store/useUIStore'
import { useSessionStore } from './store/useSessionStore'
import { FileImportPanel } from './components/import/FileImportPanel'
import { FilterPanel } from './components/filter/FilterPanel'
import { MetaPanel } from './components/meta/MetaPanel'
import { SearchPanel } from './components/search/SearchPanel'
import { TimelineView } from './components/timeline/TimelineView'
import { TreeView } from './components/tree/TreeView'
import { DetailView } from './components/detail/DetailView'

// 应用布局骨架：顶部栏 + 主/辅视图切换 + 明细面板 + 过滤面板占位
export default function App() {
  const theme = useUIStore((s) => s.theme)
  const activeView = useUIStore((s) => s.activeView)
  const setActiveView = useUIStore((s) => s.setActiveView)
  const toggleTheme = useUIStore((s) => s.toggleTheme)
  const selectEntry = useSessionStore((s) => s.selectEntry)
  const backToLatestLeaf = useSessionStore((s) => s.backToLatestLeaf)

  // 键盘导航（F6.3）：上下选择条目、g 回最新 leaf
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return
      }
      if (e.key === 'g') {
        backToLatestLeaf()
        return
      }
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
      const ids = useSessionStore.getState().derivedEntries.map((d) => d.entry.id)
      if (ids.length === 0) return
      const cur = useSessionStore.getState().selectedEntryId
      const idx = cur ? ids.indexOf(cur) : -1
      const next = e.key === 'ArrowUp' ? Math.max(0, idx - 1) : Math.min(ids.length - 1, idx + 1)
      selectEntry(ids[next])
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectEntry, backToLatestLeaf])

  return (
    <div className="app" data-theme={theme}>
      <header className="app-header">
        <h1>PI 会话轨迹可视化</h1>
        <div className="header-actions">
          <div className="view-toggle" role="tablist" aria-label="视图切换">
            <button
              role="tab"
              aria-selected={activeView === 'timeline'}
              onClick={() => setActiveView('timeline')}
            >
              时序轨迹
            </button>
            <button
              role="tab"
              aria-selected={activeView === 'tree'}
              onClick={() => setActiveView('tree')}
            >
              会话树
            </button>
          </div>
          <button className="theme-toggle" onClick={toggleTheme} aria-label="切换深浅色主题">
            {theme === 'light' ? '深色' : '浅色'}
          </button>
        </div>
      </header>

      <main className="app-main">
        <aside className="app-sidebar">
          <FileImportPanel />
          <FilterPanel />
          <MetaPanel />
          <SearchPanel />
        </aside>

        <section className="app-content" aria-label="主视图">
          {activeView === 'timeline' ? <TimelineView /> : <TreeView />}
        </section>

        <aside className="app-detail" aria-label="明细视图">
          <DetailView />
        </aside>
      </main>
    </div>
  )
}

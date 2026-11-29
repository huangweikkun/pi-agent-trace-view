// 搜索与导出面板（WP-010/WP-011）
import { useState } from 'react'
import { useSessionStore } from '../../store/useSessionStore'
import { searchEntries } from '../../lib/search'
import { exportJsonl, exportHtml } from '../../lib/export'

function download(filename: string, content: string, type: string): void {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function SearchPanel() {
  const tree = useSessionStore((s) => s.tree)
  const selectEntry = useSessionStore((s) => s.selectEntry)
  const [query, setQuery] = useState('')

  const entries = tree ? [...tree.nodesById.values()] : []
  const hits = searchEntries(entries, query)

  return (
    <section className="panel" aria-label="搜索与导出">
      <h2>搜索</h2>
      <input
        className="search-input"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="搜索消息/工具/摘要…"
        aria-label="全文搜索"
      />
      <div className="search-count">
        共 {entries.length} 条 · 命中 {hits.length}
      </div>
      {query && hits.length > 0 && (
        <ul className="search-results">
          {hits.slice(0, 50).map((h) => (
            <li key={h.entryId}>
              <button type="button" onClick={() => selectEntry(h.entryId)} title={h.snippet}>
                {h.snippet}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="export-actions">
        <button
          type="button"
          disabled={entries.length === 0}
          onClick={() => download('session.jsonl', exportJsonl(entries), 'application/jsonl')}
        >
          导出 JSONL
        </button>
        <button
          type="button"
          disabled={entries.length === 0}
          onClick={() => download('session.html', exportHtml(entries), 'text/html;charset=utf-8')}
        >
          导出 HTML
        </button>
      </div>
    </section>
  )
}

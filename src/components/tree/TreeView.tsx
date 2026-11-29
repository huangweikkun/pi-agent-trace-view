// 会话树辅助视图（WP-006）
import type { ReactNode } from 'react'
import { useSessionStore } from '../../store/useSessionStore'
import { useFilterStore } from '../../store/useFilterStore'
import { applyFilter } from '../../lib/filter'
import { roleOf } from '../../lib/display'

export function TreeView() {
  const tree = useSessionStore((s) => s.tree)
  const selectedEntryId = useSessionStore((s) => s.selectedEntryId)
  const selectEntry = useSessionStore((s) => s.selectEntry)
  const backToLatestLeaf = useSessionStore((s) => s.backToLatestLeaf)
  const filter = useFilterStore()

  if (!tree || tree.nodesById.size === 0) {
    return (
      <section className="panel" aria-label="会话树视图">
        <h2>会话树</h2>
        <p className="placeholder">请先导入 session 文件</p>
      </section>
    )
  }

  const allEntries = [...tree.nodesById.values()]
  const matchingIds = new Set(applyFilter(allEntries, filter).map((e) => e.id))

  const children = new Map<string | null, string[]>()
  for (const e of allEntries) {
    const p = e.parentId
    if (!children.has(p)) children.set(p, [])
    children.get(p)!.push(e.id)
  }

  // 当前分支路径（active branch）
  const activePath = new Set<string>()
  let cur: string | null = tree.activeLeafId
  while (cur) {
    activePath.add(cur)
    cur = tree.nodesById.get(cur)?.parentId ?? null
  }

  const renderNode = (id: string, depth: number): ReactNode => {
    const entry = tree.nodesById.get(id)
    if (!entry) return null
    const nodeChildren = children.get(id) ?? []
    return (
      <div key={id}>
        <button
          type="button"
          className={`tree-node${activePath.has(id) ? ' active-path' : ''}${
            id === selectedEntryId ? ' selected' : ''
          }${matchingIds.has(id) ? '' : ' filtered-out'}`}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          onClick={() => selectEntry(id)}
        >
          <span className="badge">{roleOf(entry)}</span>
        </button>
        {nodeChildren.map((c) => renderNode(c, depth + 1))}
      </div>
    )
  }

  return (
    <section className="panel" aria-label="会话树视图">
      <div className="tree-toolbar">
        <button type="button" onClick={backToLatestLeaf}>
          回到最新 leaf
        </button>
      </div>
      <div className="tree">{tree.roots.map((r) => renderNode(r, 0))}</div>
    </section>
  )
}

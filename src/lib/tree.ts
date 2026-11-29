// 会话树构建（WP-003）
import type { Entry } from '../types/session'
import type { SessionTree } from '../types/tree'

/**
 * 基于 id/parentId 建树，正确处理多根（parentId: null 或多个），
 * 并识别当前 leaf（active branch，取文件末尾条目）。
 */
export function buildTree(entries: Entry[]): SessionTree {
  const nodesById = new Map<string, Entry>()
  const roots = new Set<string>()

  for (const e of entries) {
    nodesById.set(e.id, e)
  }

  for (const e of entries) {
    // 根：parentId 为 null，或父节点缺失（悬挂节点也视为根）
    if (e.parentId === null || !nodesById.has(e.parentId)) {
      roots.add(e.id)
    }
  }

  // 当前 leaf：文件末尾条目为当前位置
  const activeLeafId = entries.length > 0 ? entries[entries.length - 1].id : null

  return { roots: [...roots], nodesById, activeLeafId }
}

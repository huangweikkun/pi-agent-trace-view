import { describe, it, expect } from 'vitest'
import { buildTree } from '../src/lib/tree'
import type { Entry } from '../src/types/session'

function entry(id: string, parentId: string | null, timestamp: string | null = null): Entry {
  return { id, parentId, type: 'message', timestamp }
}

describe('buildTree', () => {
  it('多根（parentId:null）均识别为根', () => {
    const entries = [entry('r1', null), entry('c1', 'r1'), entry('r2', null)]
    const tree = buildTree(entries)
    expect(tree.roots).toContain('r1')
    expect(tree.roots).toContain('r2')
    expect(tree.nodesById.has('c1')).toBe(true)
  })

  it('悬挂节点（父缺失）视为根', () => {
    const entries = [entry('r1', null), entry('orphan', 'missing')]
    const tree = buildTree(entries)
    expect(tree.roots).toContain('orphan')
  })

  it('activeLeafId 取文件末尾条目', () => {
    const entries = [entry('r1', null), entry('c1', 'r1'), entry('c2', 'c1')]
    const tree = buildTree(entries)
    expect(tree.activeLeafId).toBe('c2')
  })

  it('空输入返回空树', () => {
    const tree = buildTree([])
    expect(tree.roots).toHaveLength(0)
    expect(tree.activeLeafId).toBeNull()
  })
})

import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { TreeView } from '../src/components/tree/TreeView'
import { useSessionStore } from '../src/store/useSessionStore'
import { useFilterStore } from '../src/store/useFilterStore'
import { parseJsonl } from '../src/lib/parser'
import { buildTree } from '../src/lib/tree'
import { deriveAll, deriveTurns } from '../src/lib/derive'

function seedSession(): void {
  const text = [
    '{"type":"session","id":"s","version":"v2"}',
    '{"id":"u1","parentId":null,"type":"message","timestamp":"2026-01-01T00:00:01.000Z","message":{"role":"user","content":[{"type":"text","text":"hi"}]}}',
    '{"id":"a1","parentId":"u1","type":"message","timestamp":"2026-01-01T00:00:02.000Z","message":{"role":"assistant","content":[]}}',
  ].join('\n')
  const r = parseJsonl(text)
  useSessionStore.setState({
    header: r.header,
    tree: buildTree(r.entries),
    turns: deriveTurns(r.entries),
    derivedEntries: deriveAll(r.entries),
    selectedEntryId: null,
    warnings: [],
    skipped: 0,
  })
}

beforeEach(() => {
  useSessionStore.setState({
    header: null,
    tree: null,
    turns: [],
    derivedEntries: [],
    selectedEntryId: null,
    warnings: [],
    skipped: 0,
  })
  useFilterStore.setState({ types: new Set(), roles: new Set(), preset: 'all' })
})

describe('TreeView', () => {
  it('未导入时显示占位提示', () => {
    render(<TreeView />)
    expect(screen.getByText('请先导入 session 文件')).toBeInTheDocument()
  })

  it('渲染树节点', () => {
    seedSession()
    render(<TreeView />)
    expect(screen.getByRole('button', { name: 'user' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'assistant' })).toBeInTheDocument()
  })

  it('点击节点触发选中', () => {
    seedSession()
    render(<TreeView />)
    fireEvent.click(screen.getByRole('button', { name: 'user' }))
    expect(useSessionStore.getState().selectedEntryId).toBe('u1')
  })

  it('回到最新 leaf 选中 activeLeaf', () => {
    seedSession()
    useSessionStore.setState({ selectedEntryId: 'u1' })
    render(<TreeView />)
    fireEvent.click(screen.getByRole('button', { name: '回到最新 leaf' }))
    expect(useSessionStore.getState().selectedEntryId).toBe('a1')
  })
})

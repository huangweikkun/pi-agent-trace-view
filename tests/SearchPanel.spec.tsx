import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { SearchPanel } from '../src/components/search/SearchPanel'
import { useSessionStore } from '../src/store/useSessionStore'
import { parseJsonl } from '../src/lib/parser'
import { buildTree } from '../src/lib/tree'
import { deriveAll, deriveTurns } from '../src/lib/derive'

function seed(): void {
  const text = [
    '{"type":"session","id":"s","version":"v2"}',
    '{"id":"u1","parentId":null,"type":"message","timestamp":"2026-01-01T00:00:01.000Z","message":{"role":"user","content":[{"type":"text","text":"登录 bug"}]}}',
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
})

describe('SearchPanel', () => {
  it('未导入显示 0 条', () => {
    render(<SearchPanel />)
    expect(screen.getByText(/共 0 条/)).toBeInTheDocument()
  })

  it('搜索命中并点击选中', () => {
    seed()
    render(<SearchPanel />)
    fireEvent.change(screen.getByPlaceholderText(/搜索/), { target: { value: '登录' } })
    expect(screen.getByText(/命中 1/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /登录/ }))
    expect(useSessionStore.getState().selectedEntryId).toBe('u1')
  })
})

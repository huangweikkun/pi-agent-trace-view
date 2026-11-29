import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import App from '../src/App'
import { useSessionStore } from '../src/store/useSessionStore'
import { useFilterStore } from '../src/store/useFilterStore'
import { useUIStore } from '../src/store/useUIStore'
import { parseJsonl } from '../src/lib/parser'
import { buildTree } from '../src/lib/tree'
import { deriveAll, deriveTurns } from '../src/lib/derive'

function seed(): void {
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
  useUIStore.setState({
    theme: 'light',
    activeView: 'timeline',
    importState: { fileName: null, fileSize: 0, progress: 0, phase: 'idle' },
  })
})

describe('App 键盘导航', () => {
  it('ArrowDown 依次选择条目', () => {
    seed()
    render(<App />)
    fireEvent.keyDown(document.body, { key: 'ArrowDown' })
    expect(useSessionStore.getState().selectedEntryId).toBe('u1')
    fireEvent.keyDown(document.body, { key: 'ArrowDown' })
    expect(useSessionStore.getState().selectedEntryId).toBe('a1')
  })

  it('g 回到最新 leaf', () => {
    seed()
    render(<App />)
    fireEvent.keyDown(document.body, { key: 'g' })
    expect(useSessionStore.getState().selectedEntryId).toBe('a1')
  })

  it('输入框内敲 g 不触发导航', () => {
    seed()
    useSessionStore.setState({ selectedEntryId: 'u1' })
    render(<App />)
    fireEvent.keyDown(screen.getByPlaceholderText(/搜索/), { key: 'g' })
    expect(useSessionStore.getState().selectedEntryId).toBe('u1')
  })
})

import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { TimelineView } from '../src/components/timeline/TimelineView'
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

describe('TimelineView', () => {
  it('未导入时显示占位提示', () => {
    render(<TimelineView />)
    expect(screen.getByText('请先导入 session 文件')).toBeInTheDocument()
  })

  it('渲染概览条与事件列表', () => {
    seedSession()
    const { container } = render(<TimelineView />)
    expect(screen.getByText('时长')).toBeInTheDocument()
    expect(screen.getByText('hi')).toBeInTheDocument()
    // 单块消息的耗时可归因到该步骤：a1 与父条目 u1 相差 1000ms
    const durations = Array.from(container.querySelectorAll('.step-duration')).map(
      (el) => el.textContent,
    )
    expect(durations).toContain('1.00s')
  })

  it('点击条目触发选中', () => {
    seedSession()
    render(<TimelineView />)
    fireEvent.click(screen.getByText('hi'))
    expect(useSessionStore.getState().selectedEntryId).toBe('u1')
  })
})

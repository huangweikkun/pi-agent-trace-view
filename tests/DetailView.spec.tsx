import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { DetailView } from '../src/components/detail/DetailView'
import { useSessionStore } from '../src/store/useSessionStore'
import { useFilterStore } from '../src/store/useFilterStore'
import { parseJsonl } from '../src/lib/parser'
import { buildTree } from '../src/lib/tree'
import { deriveAll, deriveTurns } from '../src/lib/derive'

function seed(isError = false): void {
  const text = [
    '{"type":"session","id":"s","version":"v2"}',
    '{"id":"u1","parentId":null,"type":"message","timestamp":"2026-01-01T00:00:01.000Z","message":{"role":"user","content":[{"type":"text","text":"run ls"}]}}',
    '{"id":"a1","parentId":"u1","type":"message","timestamp":"2026-01-01T00:00:02.000Z","message":{"role":"assistant","content":[{"type":"toolCall","id":"tc1","name":"bash","arguments":{"cmd":"ls"}}]}}',
    `{"id":"t1","parentId":"a1","type":"message","timestamp":"2026-01-01T00:00:03.000Z","message":{"role":"toolResult","toolCallId":"tc1","isError":${isError},"content":[{"type":"text","text":"file1"}]}}`,
  ].join('\n')
  const r = parseJsonl(text)
  useSessionStore.setState({
    header: r.header,
    tree: buildTree(r.entries),
    turns: deriveTurns(r.entries),
    derivedEntries: deriveAll(r.entries),
    selectedEntryId: 'a1',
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

describe('DetailView', () => {
  it('未选中时显示占位', () => {
    render(<DetailView />)
    expect(screen.getByText('选择条目查看明细')).toBeInTheDocument()
  })

  it('展示 toolCall 名称与关联 toolResult 输出', () => {
    seed(false)
    render(<DetailView />)
    expect(screen.getByText('bash')).toBeInTheDocument()
    expect(screen.getByText(/file1/)).toBeInTheDocument()
  })

  it('isError 结果高亮错误标记', () => {
    seed(true)
    render(<DetailView />)
    expect(screen.getByText('错误')).toBeInTheDocument()
  })

  it('展示工具耗时（结果时间戳 − 消息时间戳）与消息耗时', () => {
    seed(false)
    render(<DetailView />)
    expect(screen.getByText('耗时 1.00s')).toBeInTheDocument()
    expect(screen.getByText('消息耗时 1.00s')).toBeInTheDocument()
  })
})

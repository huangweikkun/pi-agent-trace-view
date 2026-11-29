import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MetaPanel } from '../src/components/meta/MetaPanel'
import { useSessionStore } from '../src/store/useSessionStore'
import { parseJsonl } from '../src/lib/parser'
import { buildTree } from '../src/lib/tree'
import { deriveAll, deriveTurns } from '../src/lib/derive'

function seed(): void {
  const text = [
    '{"type":"session","id":"s","version":"v2"}',
    '{"id":"u1","parentId":null,"type":"message","timestamp":"2026-01-01T00:00:01.000Z","message":{"role":"user","content":[{"type":"text","text":"hi"}]}}',
    '{"id":"a1","parentId":"u1","type":"message","timestamp":"2026-01-01T00:00:02.000Z","message":{"role":"assistant","model":"gpt-4","usage":{"totalTokens":100,"cost":0.5},"content":[]}}',
    '{"id":"mc1","parentId":"a1","type":"model_change","timestamp":"2026-01-01T00:00:03.000Z","from":"gpt-4","to":"claude"}',
    '{"id":"c1","parentId":"mc1","type":"compaction","timestamp":"2026-01-01T00:00:04.000Z","summary":"compacted"}',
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

describe('MetaPanel', () => {
  it('未导入时显示占位', () => {
    render(<MetaPanel />)
    expect(screen.getByText('导入 session 后展示')).toBeInTheDocument()
  })

  it('渲染 token/成本汇总', () => {
    seed()
    render(<MetaPanel />)
    expect(screen.getByText(/总 token/)).toBeInTheDocument()
    expect(screen.getByText('100')).toBeInTheDocument()
  })

  it('渲染模型切换与上下文压缩分组', () => {
    seed()
    render(<MetaPanel />)
    expect(screen.getByText(/模型切换/)).toBeInTheDocument()
    expect(screen.getByText(/上下文压缩/)).toBeInTheDocument()
  })
})

import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { FileImportPanel } from '../src/components/import/FileImportPanel'
import { useSessionStore } from '../src/store/useSessionStore'
import { useUIStore } from '../src/store/useUIStore'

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
  useUIStore.setState({
    theme: 'light',
    activeView: 'timeline',
    importState: { fileName: null, fileSize: 0, progress: 0, phase: 'idle' },
  })
})

describe('FileImportPanel', () => {
  it('渲染三种导入入口', () => {
    render(<FileImportPanel />)
    expect(screen.getByText('选择文件')).toBeInTheDocument()
    expect(screen.getByText('浏览目录')).toBeInTheDocument()
    expect(screen.getByText('加载示例')).toBeInTheDocument()
  })

  it('点击「加载示例」导入内置示例会话', async () => {
    render(<FileImportPanel />)
    fireEvent.click(screen.getByText('加载示例'))

    await waitFor(() => {
      expect(useSessionStore.getState().tree).not.toBeNull()
    })

    const state = useSessionStore.getState()
    expect(state.tree!.nodesById.size).toBeGreaterThan(10)
    expect(state.turns.length).toBe(3)
    expect(state.header?.version).toBe('v2')
    expect(state.skipped).toBe(0)
    expect(useUIStore.getState().importState.phase).toBe('done')
  })
})

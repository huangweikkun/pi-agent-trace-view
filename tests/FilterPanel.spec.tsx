import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { FilterPanel } from '../src/components/filter/FilterPanel'
import { useFilterStore } from '../src/store/useFilterStore'

beforeEach(() => {
  useFilterStore.setState({ types: new Set(), roles: new Set(), preset: 'all' })
})

describe('FilterPanel', () => {
  it('点击预设切换 preset', () => {
    render(<FilterPanel />)
    fireEvent.click(screen.getByRole('button', { name: '仅对话' }))
    expect(useFilterStore.getState().preset).toBe('conversation')
  })

  it('勾选类型后 preset 归为 all 并更新 types', () => {
    render(<FilterPanel />)
    fireEvent.click(screen.getByRole('checkbox', { name: 'compaction' }))
    expect(useFilterStore.getState().types.has('compaction')).toBe(true)
    expect(useFilterStore.getState().preset).toBe('all')
  })

  it('勾选角色后更新 roles', () => {
    render(<FilterPanel />)
    fireEvent.click(screen.getByRole('checkbox', { name: 'toolResult' }))
    expect(useFilterStore.getState().roles.has('toolResult')).toBe(true)
  })
})

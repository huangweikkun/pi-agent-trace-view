import { describe, it, expect } from 'vitest'
import { parseJsonl } from '../src/lib/parser'

const headerLine =
  '{"type":"session","id":"sess-1","version":"v2","timestamp":"2026-01-01T00:00:00.000Z","cwd":"/proj","parentSession":"p-1"}'

const msgUser =
  '{"id":"e1","parentId":null,"type":"message","timestamp":"2026-01-01T00:00:01.000Z","message":{"role":"user","content":[{"type":"text","text":"hi"}]}}'

describe('parseJsonl', () => {
  it('解析 SessionHeader 并提取元信息', () => {
    const result = parseJsonl(`${headerLine}\n${msgUser}`)
    expect(result.header?.id).toBe('sess-1')
    expect(result.header?.version).toBe('v2')
    expect(result.header?.cwd).toBe('/proj')
    expect(result.header?.parentSession).toBe('p-1')
    expect(result.entries).toHaveLength(1)
    expect(result.skipped).toBe(0)
  })

  it('损坏行容错：跳过并计数，不中断', () => {
    const bad = '{invalid json'
    const result = parseJsonl(`${headerLine}\n${bad}\n${msgUser}`)
    expect(result.skipped).toBe(1)
    expect(result.entries).toHaveLength(1)
    expect(result.warnings[0].reason).toContain('JSON 解析失败')
  })

  it('未知 type 容错：跳过并计数', () => {
    const unknown = '{"id":"x","parentId":null,"type":"unknown_type","timestamp":"2026-01-01T00:00:02.000Z"}'
    const result = parseJsonl(`${headerLine}\n${unknown}\n${msgUser}`)
    expect(result.skipped).toBe(1)
    expect(result.entries).toHaveLength(1)
    expect(result.warnings[0].reason).toContain('未知 type')
  })

  it('空行不计数', () => {
    const result = parseJsonl(`${headerLine}\n\n${msgUser}\n\n`)
    expect(result.skipped).toBe(0)
    expect(result.entries).toHaveLength(1)
  })

  it('v3 兼容：hookMessage 归一化为 custom', () => {
    const hook = '{"id":"x","parentId":null,"type":"hookMessage","timestamp":"2026-01-01T00:00:02.000Z"}'
    const result = parseJsonl(`${headerLine}\n${hook}`)
    expect(result.entries[0].type).toBe('custom')
  })

  it('进度回调按比例推进', () => {
    const seen: number[] = []
    parseJsonl(`${headerLine}\n${msgUser}`, (p) => seen.push(p))
    expect(seen.length).toBeGreaterThan(0)
    expect(seen[seen.length - 1]).toBeLessThanOrEqual(1)
  })
})

import { describe, it, expect } from 'vitest'
import { exportJsonl, exportHtml } from '../src/lib/export'
import type { Entry } from '../src/types/session'

const entries: Entry[] = [
  {
    id: 'u1',
    parentId: null,
    type: 'message',
    timestamp: null,
    message: {
      role: 'user',
      content: [{ type: 'text', text: 'hi <script>alert(1)</script>' }],
    },
  },
]

describe('exportJsonl', () => {
  it('序列化为 JSONL', () => {
    const out = exportJsonl(entries)
    expect(out).toContain('"id":"u1"')
    expect(out).not.toContain('\n\n')
  })
})

describe('exportHtml', () => {
  it('生成自包含 HTML', () => {
    const out = exportHtml(entries)
    expect(out).toContain('<!doctype html>')
    expect(out).toContain('PI 会话导出')
  })

  it('转义会话内容防 XSS', () => {
    const out = exportHtml(entries)
    expect(out).not.toContain('<script>')
    expect(out).toContain('&lt;script&gt;')
  })
})

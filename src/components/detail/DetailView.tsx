// 明细视图（WP-008）：展示选中条目的完整内容
import type { ReactNode } from 'react'
import { useSessionStore } from '../../store/useSessionStore'
import { CodeBlock } from './CodeBlock'
import { formatMs, toMillis } from '../../lib/display'
import type { Entry, MessageEntry, ContentBlock, Usage } from '../../types/session'
import type { SessionTree } from '../../types/tree'

function formatJson(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}

function findToolResult(tree: SessionTree, toolCallId: string): Entry | undefined {
  for (const e of tree.nodesById.values()) {
    if (e.type !== 'message') continue
    const msg = (e as MessageEntry).message
    if (msg?.role === 'toolResult' && msg.toolCallId === toolCallId) return e
  }
  return undefined
}

function formatCost(cost?: Usage['cost']): string {
  if (cost == null) return '—'
  if (typeof cost === 'number') return String(cost)
  if (typeof cost.total === 'number') return cost.total.toFixed(6)
  return '—'
}

function renderUsage(usage?: Usage): ReactNode {
  if (!usage) return null
  return (
    <dl className="usage-list">
      <dt>input</dt><dd>{usage.input ?? '—'}</dd>
      <dt>output</dt><dd>{usage.output ?? '—'}</dd>
      <dt>cacheRead</dt><dd>{usage.cacheRead ?? '—'}</dd>
      <dt>cacheWrite</dt><dd>{usage.cacheWrite ?? '—'}</dd>
      <dt>totalTokens</dt><dd>{usage.totalTokens ?? '—'}</dd>
      <dt>cost</dt><dd>{formatCost(usage.cost)}</dd>
    </dl>
  )
}

function renderContentBlocks(entry: Entry, tree: SessionTree): ReactNode {
  const content = (entry as MessageEntry).message?.content
  if (typeof content === 'string') {
    return <p className="block-text">{content}</p>
  }
  const blocks = content ?? []
  return blocks.map((block: ContentBlock, i: number) => {
    if (block.type === 'text') {
      return <p key={i} className="block-text">{block.text}</p>
    }
    if (block.type === 'thinking') {
      return (
        <details key={i} className="block-thinking">
          <summary>思考内容</summary>
          <p>{block.thinking}</p>
        </details>
      )
    }
    if (block.type === 'toolCall') {
      const result = findToolResult(tree, block.id)
      const resultMsg = result ? (result as MessageEntry).message : undefined
      const resultContent = resultMsg?.content
      const output =
        typeof resultContent === 'string'
          ? resultContent
          : (resultContent ?? [])
              .filter((b) => b.type === 'text')
              .map((b) => (b.type === 'text' ? b.text : ''))
              .join('\n')
      // 工具耗时：toolResult 时间戳 − 所属 assistant 消息时间戳（PI 无块级时间戳，无法更细）
      const entryTs = toMillis(entry.timestamp)
      const resultTs = result ? toMillis(result.timestamp) : null
      const toolMs =
        resultTs !== null && entryTs !== null && resultTs >= entryTs ? resultTs - entryTs : null
      return (
        <div key={i} className={`tool-call${resultMsg?.isError ? ' error' : ''}`}>
          <div className="tool-call-header">
            <span className="badge">{block.name}</span>
            <span className="tool-id">{block.id}</span>
          </div>
          <details>
            <summary>入参</summary>
            <CodeBlock code={formatJson(block.arguments ?? block.input)} title="input" />
          </details>
          {result && (
            <div className="tool-result">
              <div className="tool-result-header">
                <span>结果</span>
                {toolMs !== null && <span className="tool-duration">耗时 {formatMs(toolMs)}</span>}
                {resultMsg?.isError && <span className="error-tag">错误</span>}
              </div>
              <CodeBlock code={output || '(无输出)'} title="output" />
            </div>
          )}
        </div>
      )
    }
    return null
  })
}

export function DetailView() {
  const tree = useSessionStore((s) => s.tree)
  const selectedEntryId = useSessionStore((s) => s.selectedEntryId)
  const derivedEntries = useSessionStore((s) => s.derivedEntries)

  const entry = selectedEntryId && tree ? tree.nodesById.get(selectedEntryId) : undefined
  const derived = derivedEntries.find((d) => d.entry.id === selectedEntryId)

  if (!entry) {
    return (
      <section className="panel" aria-label="明细视图">
        <h2>明细</h2>
        <p className="placeholder">选择条目查看明细</p>
      </section>
    )
  }

  const msg = entry.type === 'message' ? (entry as MessageEntry).message : undefined
  const meta = entry as Entry & Record<string, unknown>

  return (
    <section className="panel" aria-label="明细视图">
      <h2>明细</h2>
      <div className={`detail status-${derived?.status ?? 'unknown'}`}>
        <div className="detail-meta">
          <span className="badge">{msg?.role ?? entry.type}</span>
          <span className="step-no">R{derived?.turnId != null ? derived.turnId + 1 : '—'}</span>
          <span className="detail-id">{entry.id}</span>
        </div>
        <div className="detail-timing">
          <span>开始 {entry.timestamp ?? '—'}</span>
          <span>消息耗时 {derived?.duration != null ? formatMs(derived.duration) : '—'}</span>
        </div>

        {entry.type === 'message' && msg && (
          <>
            {msg.model && <div className="detail-line">model: {msg.model}</div>}
            {msg.stopReason && <div className="detail-line">stopReason: {msg.stopReason}</div>}
            {renderContentBlocks(entry, tree!)}
            {msg.usage && renderUsage(msg.usage)}
          </>
        )}

        {entry.type === 'model_change' && (
          <div className="detail-line">model_change: {String(meta.from ?? '')} → {String(meta.to ?? '')}</div>
        )}

        {entry.type === 'compaction' && (
          <>
            <div className="detail-line">summary: {String(meta.summary ?? '—')}</div>
            <div className="detail-line">tokensBefore: {String(meta.tokensBefore ?? '—')}</div>
            <div className="detail-line">firstKeptEntryId: {String(meta.firstKeptEntryId ?? '—')}</div>
          </>
        )}

        {entry.type === 'context_edit' && (
          <>
            <div className="detail-line">targetId: {String(meta.targetId ?? '—')}</div>
            <div className="detail-line">replacement: {String(meta.replacement ?? 'null')}</div>
          </>
        )}

        {entry.type === 'branch_summary' && (
          <>
            <div className="detail-line">summary: {String(meta.summary ?? '—')}</div>
            <div className="detail-line">fromId: {String(meta.fromId ?? '—')}</div>
          </>
        )}

        {entry.type === 'label' && (
          <div className="detail-line">label: {String(meta.name ?? '')}</div>
        )}

        {entry.type === 'custom' && (
          <div className="detail-line">customType: {String(meta.customType ?? '—')}</div>
        )}

        {entry.type === 'custom_message' && (
          <>
            <div className="detail-line">customType: {String(meta.customType ?? '—')}</div>
            <div className="detail-line">content: {String(meta.content ?? '—')}</div>
          </>
        )}

        {entry.type === 'usage' && renderUsage((entry as Entry & { usage?: Usage }).usage)}

        {entry.type === 'session_info' && (
          <div className="detail-line">name: {String(meta.name ?? '—')}</div>
        )}
      </div>
    </section>
  )
}

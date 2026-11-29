// 元信息与成本面板（WP-009）
import { useSessionStore } from '../../store/useSessionStore'
import { computeUsageSummary } from '../../lib/usage'
import type { Entry } from '../../types/session'

function str(e: Entry, key: string): string {
  const v = (e as Entry & Record<string, unknown>)[key]
  return v == null ? '—' : String(v)
}

export function MetaPanel() {
  const tree = useSessionStore((s) => s.tree)
  const entries = tree ? [...tree.nodesById.values()] : []

  if (!tree || entries.length === 0) {
    return (
      <section className="panel" aria-label="元信息与成本">
        <h2>元信息与成本</h2>
        <p className="placeholder">导入 session 后展示</p>
      </section>
    )
  }

  const summary = computeUsageSummary(entries)
  const modelChanges = entries.filter((e) => e.type === 'model_change')
  const compactions = entries.filter((e) => e.type === 'compaction')
  const thinkingChanges = entries.filter((e) => e.type === 'thinking_level_change')

  return (
    <section className="panel" aria-label="元信息与成本">
      <h2>元信息与成本</h2>

      <div className="usage-summary">
        <div>
          总 token <strong>{summary.totalTokens}</strong>
        </div>
        <div>
          总成本 <strong>{summary.totalCost ? summary.totalCost.toFixed(4) : '—'}</strong>
        </div>
      </div>
      {[...summary.byModel.entries()].map(([model, u]) => (
        <div key={model} className="usage-by-model">
          {model}: {u.tokens} token / {u.cost ? u.cost.toFixed(4) : '—'}
        </div>
      ))}

      {modelChanges.length > 0 && (
        <div className="meta-group">
          <div className="meta-group-title">模型切换（{modelChanges.length}）</div>
          {modelChanges.map((e) => (
            <div key={e.id} className="meta-item">
              {str(e, 'from')} → {str(e, 'to')}
            </div>
          ))}
        </div>
      )}

      {thinkingChanges.length > 0 && (
        <div className="meta-group">
          <div className="meta-group-title">思考级别变更（{thinkingChanges.length}）</div>
          {thinkingChanges.map((e) => (
            <div key={e.id} className="meta-item">
              {str(e, 'level')}
            </div>
          ))}
        </div>
      )}

      {compactions.length > 0 && (
        <div className="meta-group">
          <div className="meta-group-title">上下文压缩（{compactions.length}）</div>
          {compactions.map((e) => (
            <div key={e.id} className="meta-item">
              {str(e, 'summary').slice(0, 80)}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

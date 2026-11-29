// 消息类型过滤面板（WP-007）
import { useFilterStore } from '../../store/useFilterStore'
import type { EntryType, MessageRole } from '../../types/session'
import type { FilterPreset } from '../../types/ui'

const ENTRY_TYPES: EntryType[] = [
  'message',
  'model_change',
  'thinking_level_change',
  'usage',
  'compaction',
  'context_edit',
  'branch_summary',
  'custom',
  'custom_message',
  'label',
  'session_info',
]

const ROLES: MessageRole[] = ['system', 'user', 'assistant', 'toolResult']

const PRESETS: { id: FilterPreset; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'conversation', label: '仅对话' },
  { id: 'tools', label: '仅工具' },
  { id: 'meta', label: '仅元事件' },
]

export function FilterPanel() {
  const types = useFilterStore((s) => s.types)
  const roles = useFilterStore((s) => s.roles)
  const preset = useFilterStore((s) => s.preset)
  const setTypes = useFilterStore((s) => s.setTypes)
  const setRoles = useFilterStore((s) => s.setRoles)
  const setPreset = useFilterStore((s) => s.setPreset)

  const toggleType = (t: EntryType): void => {
    const next = new Set(types)
    if (next.has(t)) next.delete(t)
    else next.add(t)
    setTypes(next)
    setPreset('all')
  }

  const toggleRole = (r: MessageRole): void => {
    const next = new Set(roles)
    if (next.has(r)) next.delete(r)
    else next.add(r)
    setRoles(next)
    setPreset('all')
  }

  return (
    <section className="panel" aria-label="过滤面板">
      <h2>过滤</h2>
      <div className="preset-group">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={preset === p.id ? 'active' : ''}
            aria-pressed={preset === p.id}
            onClick={() => setPreset(p.id)}
          >
            {p.label}
          </button>
        ))}
      </div>
      <fieldset className="filter-group">
        <legend>类型</legend>
        {ENTRY_TYPES.map((t) => (
          <label key={t} className="filter-check">
            <input type="checkbox" checked={types.has(t)} onChange={() => toggleType(t)} />
            <span>{t}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className="filter-group">
        <legend>角色</legend>
        {ROLES.map((r) => (
          <label key={r} className="filter-check">
            <input type="checkbox" checked={roles.has(r)} onChange={() => toggleRole(r)} />
            <span>{r}</span>
          </label>
        ))}
      </fieldset>
    </section>
  )
}

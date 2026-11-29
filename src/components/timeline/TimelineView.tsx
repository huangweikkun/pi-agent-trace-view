// 时序轨迹主视图（WP-005）：概览条 + 事件列表 + 视图切换 + 图例/时间刻度
import { useMemo, useRef, useState } from 'react'
import { useSessionStore } from '../../store/useSessionStore'
import { useFilterStore } from '../../store/useFilterStore'
import { applyFilter } from '../../lib/filter'
import { buildTraceSteps, stepColor } from '../../lib/trace'
import type { TraceStep, StepKind } from '../../lib/trace'
import { formatMs, toMillis } from '../../lib/display'

type ViewMode = 'duration' | 'round' | 'invocation'

const MODE_LABEL: Record<ViewMode, string> = {
  duration: '时长',
  round: '轮次',
  invocation: '调用',
}

const LEGEND: { kind: StepKind; label: string }[] = [
  { kind: 'thinking', label: '思考' },
  { kind: 'toolCall', label: '工具' },
  { kind: 'user', label: '用户' },
  { kind: 'meta', label: '元事件' },
]

// 概览条同一 entry 只画一段，颜色取该 entry 内优先级最高的步骤
const KIND_PRIORITY: Record<StepKind, number> = {
  toolCall: 5,
  toolResult: 5,
  thinking: 4,
  user: 4,
  text: 3,
  system: 2,
  meta: 2,
}

interface StepGroup {
  id: string
  title: string | null
  meta: string
  steps: TraceStep[]
}

interface OverviewSeg {
  key: string
  entryId: string
  left: number // 起点（%）
  width: number // 宽度（%），按耗时/间隔绘制
  color: string
  title: string
  timeLabel: string
  durationMs: number | null
}

function formatClock(ms: number): string {
  const d = new Date(ms)
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  const ss = String(d.getSeconds()).padStart(2, '0')
  return `${hh}:${mm}:${ss}`
}

function groupSteps(steps: TraceStep[], mode: ViewMode): StepGroup[] {
  if (mode === 'duration') return [{ id: 'flat', title: null, meta: '', steps }]

  const groups: StepGroup[] = []
  const map = new Map<string, StepGroup>()
  let invSeq = 0

  const getGroup = (key: string, makeTitle: () => string): StepGroup => {
    let g = map.get(key)
    if (!g) {
      g = { id: key, title: makeTitle(), meta: '', steps: [] }
      map.set(key, g)
      groups.push(g)
    }
    return g
  }

  for (const s of steps) {
    if (mode === 'round') {
      getGroup(`r${s.turnId ?? -1}`, () =>
        s.turnId != null ? `Round ${s.turnId + 1}` : '未归属轮次',
      ).steps.push(s)
    } else if (s.invocationId) {
      getGroup(`i${s.invocationId}`, () => {
        invSeq++
        const t = toMillis(s.timestamp)
        return t !== null ? `Invocation ${invSeq} · ${formatClock(t)}` : `Invocation ${invSeq}`
      }).steps.push(s)
    } else {
      getGroup('i-none', () => '未归属调用').steps.push(s)
    }
  }

  // 分组副标题：时间跨度 + 调用时长 + 步骤数
  for (const g of groups) {
    const ts = g.steps.map((s) => toMillis(s.timestamp)).filter((t): t is number => t !== null)
    const min = ts.length > 0 ? Math.min(...ts) : null
    const max = ts.length > 0 ? Math.max(...ts) : null
    const range = min !== null && max !== null ? `${formatClock(min)}–${formatClock(max)}` : ''
    const span = min !== null && max !== null ? max - min : null
    g.meta = [range, span !== null && span > 0 ? `耗时 ${formatMs(span)}` : '', `${g.steps.length} 步`]
      .filter(Boolean)
      .join(' · ')
  }

  return groups
}

// 按 entry 去重生成概览条片段（同一 entry 的多个内容块时间戳相同，避免互相遮挡）。
// 宽度按「耗时占时间轴的比例」绘制，并裁到下一段起点为止：有色=忙碌，空白=空档。
function buildOverviewSegs(steps: TraceStep[], tMin: number, tRange: number): OverviewSeg[] {
  const byEntry = new Map<string, { seg: OverviewSeg; priority: number }>()
  for (const s of steps) {
    const t = toMillis(s.timestamp)
    if (t === null) continue
    const priority = s.status === 'error' || s.status === 'cancelled' ? 100 : KIND_PRIORITY[s.kind] ?? 0
    const prev = byEntry.get(s.entryId)
    if (!prev) {
      byEntry.set(s.entryId, {
        priority,
        seg: {
          key: s.key,
          entryId: s.entryId,
          left: ((t - tMin) / tRange) * 100,
          width: 0,
          color: stepColor(s.kind, s.status),
          title: s.label,
          timeLabel: formatClock(t),
          durationMs: s.entryDuration,
        },
      })
    } else if (priority > prev.priority) {
      prev.priority = priority
      prev.seg = { ...prev.seg, key: s.key, color: stepColor(s.kind, s.status), title: s.label }
    }
  }

  const list = [...byEntry.values()]
    .map((v) => v.seg)
    .sort((a, b) => a.left - b.left)

  for (let i = 0; i < list.length; i++) {
    const cur = list[i]
    const gap = i + 1 < list.length ? list[i + 1].left - cur.left : null
    let w = gap ?? 0.6
    if (cur.durationMs != null && cur.durationMs > 0) {
      const byDuration = (cur.durationMs / tRange) * 100
      w = gap !== null ? Math.min(gap, byDuration) : byDuration
    }
    cur.width = Math.max(w, 0.35)
  }

  return list
}

export function TimelineView() {
  const tree = useSessionStore((s) => s.tree)
  const turns = useSessionStore((s) => s.turns)
  const derivedEntries = useSessionStore((s) => s.derivedEntries)
  const selectedEntryId = useSessionStore((s) => s.selectedEntryId)
  const selectEntry = useSessionStore((s) => s.selectEntry)
  const filter = useFilterStore()
  const [mode, setMode] = useState<ViewMode>('duration')
  const rowRefs = useRef(new Map<string, HTMLButtonElement>())
  const listRef = useRef<HTMLDivElement>(null)

  const allSteps = useMemo(() => buildTraceSteps(derivedEntries), [derivedEntries])

  // 列表与概览条统一使用过滤后的步骤，避免点击概览条跳转到不可见行
  const steps = useMemo(() => {
    const matchingIds = new Set(
      applyFilter(
        derivedEntries.map((d) => d.entry),
        filter,
      ).map((e) => e.id),
    )
    return allSteps.filter((s) => matchingIds.has(s.entryId))
  }, [allSteps, derivedEntries, filter])

  const times = useMemo(
    () => allSteps.map((s) => toMillis(s.timestamp)).filter((t): t is number => t !== null),
    [allSteps],
  )
  const hasTime = times.length > 0
  const tMin = hasTime ? Math.min(...times) : 0
  const tMax = hasTime ? Math.max(...times) : 0
  const tRange = tMax - tMin || 1

  const overview = useMemo(
    () => (hasTime ? buildOverviewSegs(steps, tMin, tRange) : []),
    [steps, hasTime, tMin, tRange],
  )

  const groups = useMemo(() => groupSteps(steps, mode), [steps, mode])

  // 每个条目的首个步骤 key：多块消息无法拆分耗时，仅在首块展示一条「消息耗时」
  const firstKeyByEntry = useMemo(() => {
    const m = new Map<string, string>()
    for (const s of steps) if (!m.has(s.entryId)) m.set(s.entryId, s.key)
    return m
  }, [steps])

  if (!tree || tree.nodesById.size === 0) {
    return (
      <section className="panel" aria-label="时序轨迹视图">
        <h2>时序轨迹</h2>
        <p className="placeholder">请先导入 session 文件</p>
      </section>
    )
  }

  // 只滚动事件列表容器，避免整页跳动
  const jumpTo = (key: string, entryId: string): void => {
    selectEntry(entryId)
    const row = rowRefs.current.get(key)
    const container = listRef.current
    if (!row || !container) return
    const top = row.offsetTop - (container.clientHeight - row.clientHeight) / 2
    container.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
  }

  return (
    <section className="panel timeline-view" aria-label="时序轨迹视图">
      <div className="trace-toolbar">
        <div className="mode-toggle" role="tablist" aria-label="轨迹视图维度">
          {(Object.keys(MODE_LABEL) as ViewMode[]).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              className={mode === m ? 'active' : ''}
              onClick={() => setMode(m)}
            >
              {MODE_LABEL[m]}
            </button>
          ))}
        </div>
        <div className="trace-summary">
          <span>{hasTime ? formatMs(tMax - tMin) : '—'}</span>
          <span>·</span>
          <span>{turns.length} 轮</span>
          <span>·</span>
          <span>{steps.length} 步</span>
        </div>
      </div>

      {hasTime && (
        <>
          <div className="overview-bar" aria-label="轨迹概览">
            {overview.map((seg) => (
              <button
                key={seg.key}
                type="button"
                className="overview-seg"
                style={{ left: `${seg.left}%`, width: `${seg.width}%`, backgroundColor: seg.color }}
                title={`${seg.timeLabel} ${seg.title}`}
                aria-label={`跳转到 ${seg.timeLabel} 的 ${seg.title}`}
                onClick={() => jumpTo(seg.key, seg.entryId)}
              />
            ))}
          </div>

          <div className="overview-scale">
            <span>{formatClock(tMin)}</span>
            <span>{formatClock(tMax)}</span>
          </div>
        </>
      )}

      <div className="overview-legend">
        {LEGEND.map((l) => (
          <span key={l.kind} className="legend-item">
            <i className="legend-dot" style={{ backgroundColor: stepColor(l.kind, 'unknown') }} />
            {l.label}
          </span>
        ))}
      </div>

      {steps.length === 0 ? (
        <p className="placeholder">当前过滤条件下无可见步骤</p>
      ) : (
        <div className="event-list" ref={listRef}>
          {groups.map((g) => (
            <div key={g.id} className="event-group">
              {g.title && (
                <div className="event-group-header">
                  <span>{g.title}</span>
                  {g.meta && <span className="group-meta">{g.meta}</span>}
                </div>
              )}
              {g.steps.map((s) => {
                const clock = toMillis(s.timestamp)
                // 步骤耗时优先；多块消息的首块回退到条目耗时（消息耗时）
                const isFirstOfEntry = firstKeyByEntry.get(s.entryId) === s.key
                const dur = s.duration ?? (isFirstOfEntry ? s.entryDuration : null)
                return (
                  <button
                    key={s.key}
                    type="button"
                    ref={(el) => {
                      if (el) rowRefs.current.set(s.key, el)
                      else rowRefs.current.delete(s.key)
                    }}
                    className={`event-row${s.entryId === selectedEntryId ? ' selected' : ''}`}
                    onClick={() => selectEntry(s.entryId)}
                  >
                    <span className="diamond" style={{ color: stepColor(s.kind, s.status) }}>
                      ◆
                    </span>
                    <span className="step-no">
                      R{s.turnId != null ? s.turnId + 1 : '—'} · S{s.stepNo}
                    </span>
                    <span className="step-time">{clock !== null ? formatClock(clock) : '—'}</span>
                    <span className="event-label">{s.label || '(无内容)'}</span>
                    {dur != null && (
                      <span
                        className="step-duration"
                        title={s.duration == null ? '消息耗时（无法拆分到单个步骤）' : '步骤耗时'}
                      >
                        {formatMs(dur)}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

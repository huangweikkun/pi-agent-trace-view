// 数据导入面板（WP-004）
import { useCallback, useRef, useState } from 'react'
import demoSession from '../../../samples/demo-session.jsonl?raw'
import { parseJsonl } from '../../lib/parser'
import { buildTree } from '../../lib/tree'
import { deriveAll, deriveTurns } from '../../lib/derive'
import { useSessionStore } from '../../store/useSessionStore'
import { useUIStore } from '../../store/useUIStore'

export function FileImportPanel() {
  const setSession = useSessionStore((s) => s.setSession)
  const header = useSessionStore((s) => s.header)
  const skipped = useSessionStore((s) => s.skipped)
  const totalEntries = useSessionStore((s) => (s.tree ? s.tree.nodesById.size : 0))
  const importState = useUIStore((s) => s.importState)
  const setImportState = useUIStore((s) => s.setImportState)
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback(
    async (file: File) => {
      setImportState({ fileName: file.name, fileSize: file.size, progress: 0, phase: 'reading' })
      const text = await file.text()
      setImportState({ fileName: file.name, fileSize: file.size, progress: 0, phase: 'parsing' })
      const result = parseJsonl(text, (p) => {
        setImportState({ fileName: file.name, fileSize: file.size, progress: p, phase: 'parsing' })
      })
      const tree = buildTree(result.entries)
      const turns = deriveTurns(result.entries)
      const derivedEntries = deriveAll(result.entries)
      setSession({
        header: result.header,
        tree,
        turns,
        derivedEntries,
        warnings: result.warnings,
        skipped: result.skipped,
      })
      setImportState({ fileName: file.name, fileSize: file.size, progress: 1, phase: 'done' })
    },
    [setSession, setImportState],
  )

  const onDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      setDragOver(false)
      const file = e.dataTransfer.files?.[0]
      if (file) void handleFile(file)
    },
    [handleFile],
  )

  const onSelectFile = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) void handleFile(file)
      e.target.value = ''
    },
    [handleFile],
  )

  // 加载内置示例数据（零门槛演示入口）
  const loadDemo = useCallback(() => {
    const file = new File([demoSession], 'demo-session.jsonl', { type: 'application/jsonl' })
    void handleFile(file)
  }, [handleFile])

  // File System Access API 目录浏览（渐进增强，不支持时回退文件选择器）
  const browseDirectory = useCallback(async () => {
    type DirPicker = () => Promise<{
      values: () => AsyncIterable<{ kind: string; name: string; getFile?: () => Promise<File> }>
    }>
    const picker = (window as unknown as { showDirectoryPicker?: DirPicker }).showDirectoryPicker
    if (!picker) {
      fileInputRef.current?.click()
      return
    }
    try {
      const dir = await picker()
      const jsonlFiles: { name: string; getFile: () => Promise<File> }[] = []
      for await (const entry of dir.values()) {
        if (entry.kind === 'file' && entry.name.endsWith('.jsonl') && entry.getFile) {
          jsonlFiles.push({ name: entry.name, getFile: entry.getFile })
        }
      }
      if (jsonlFiles.length > 0) {
        void handleFile(await jsonlFiles[0].getFile())
      }
    } catch {
      // 用户取消目录选择，忽略
    }
  }, [handleFile])

  const progress = Math.round(importState.progress * 100)

  return (
    <section className="panel" aria-label="数据导入">
      <h2>数据导入</h2>
      <div
        className={`drop-zone${dragOver ? ' drag-over' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        role="button"
        tabIndex={0}
        aria-label="拖拽或选择 .jsonl 文件"
      >
        <p>拖拽 .jsonl 文件到此处，或</p>
        <div className="import-actions">
          <button type="button" onClick={() => fileInputRef.current?.click()}>
            选择文件
          </button>
          <button type="button" onClick={() => void browseDirectory()}>
            浏览目录
          </button>
          <button type="button" onClick={loadDemo} title="加载内置演示会话">
            加载示例
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept=".jsonl,.json"
          onChange={onSelectFile}
          hidden
        />
      </div>

      {importState.phase === 'parsing' && (
        <div className="progress" role="status" aria-label="解析进度">
          <progress value={progress} max={100} />
          <span>{progress}%</span>
        </div>
      )}

      {importState.phase === 'done' && (
        <div className="import-result" role="status">
          <p className="file-name">{importState.fileName}</p>
          <p>
            成功 {totalEntries} 条 / 跳过 {skipped} 条
          </p>
          {header && <p className="meta">version: {header.version ?? '—'}</p>}
        </div>
      )}
    </section>
  )
}

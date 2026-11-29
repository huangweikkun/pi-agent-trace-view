// 代码块：折叠 + 复制（WP-008，F4.4/F4.5）
import { useState } from 'react'

const FOLD_THRESHOLD = 500

export function CodeBlock({ code, title }: { code: string; title?: string }) {
  const [folded, setFolded] = useState(code.length > FOLD_THRESHOLD)
  const [copied, setCopied] = useState(false)

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // 剪贴板不可用时忽略
    }
  }

  const shown = folded ? `${code.slice(0, FOLD_THRESHOLD)}…` : code

  return (
    <div className="code-block">
      <div className="code-toolbar">
        {title && <span className="code-title">{title}</span>}
        {code.length > FOLD_THRESHOLD && (
          <button type="button" onClick={() => setFolded(!folded)}>
            {folded ? '展开' : '折叠'}
          </button>
        )}
        <button type="button" onClick={() => void copy()}>
          {copied ? '已复制' : '复制'}
        </button>
      </div>
      <pre className="code">
        <code>{shown}</code>
      </pre>
    </div>
  )
}

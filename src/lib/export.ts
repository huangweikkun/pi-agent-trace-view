// 导出与分享（WP-011）
import type { Entry } from '../types/session'
import { labelOf } from './display'

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * 导出为 JSONL（F7.1）。
 */
export function exportJsonl(entries: Entry[]): string {
  return entries.map((e) => JSON.stringify(e)).join('\n')
}

/**
 * 导出为自包含 HTML，可离线打开（F7.2/NFR4）。
 * 会话内容经过 HTML 转义，防 XSS。
 */
export function exportHtml(entries: Entry[]): string {
  const rows = entries
    .map(
      (e) =>
        `<tr><td>${escapeHtml(e.id)}</td><td>${escapeHtml(e.type)}</td><td>${escapeHtml(labelOf(e))}</td></tr>`,
    )
    .join('')
  return `<!doctype html>
<html lang="zh-CN">
<head><meta charset="utf-8"><title>PI 会话导出</title>
<style>body{font-family:system-ui,-apple-system,sans-serif;max-width:960px;margin:0 auto;padding:16px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:6px 8px;font-size:13px;text-align:left;word-break:break-word}th{background:#f5f5f5}</style>
</head>
<body><h1>PI 会话导出</h1><p>共 ${entries.length} 条</p>
<table><thead><tr><th>id</th><th>type</th><th>内容</th></tr></thead><tbody>${rows}</tbody></table>
</body></html>`
}

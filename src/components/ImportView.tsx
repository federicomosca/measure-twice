import { useRef, useState } from 'react'
import { importObsidianVault, type ImportReport } from '../db/obsidianImport'

type Props = {
  onImported: () => void
  onBack: () => void
}

export function ImportView({ onImported, onBack }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [report, setReport] = useState<ImportReport | null>(null)
  const [error, setError] = useState<string | null>(null)

  const onPick = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setBusy(true)
    setError(null)
    setReport(null)
    try {
      const payload = await Promise.all(
        [...files]
          .filter((f) => f.name.endsWith('.md'))
          .map(async (f) => ({
            path: (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name,
            content: await f.text(),
          })),
      )
      if (payload.length === 0) {
        setError('No markdown files found in the selection.')
        return
      }
      const replace = confirm(
        'Replace all local MTCO data with this Obsidian import? Cancel to merge/add on top of existing rows (accounts with the same name are skipped).',
      )
      const result = importObsidianVault(payload, { replace })
      setReport(result)
      onImported()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Workspace
          </button>
          <h1>Import Obsidian</h1>
          <p className="muted small">
            Local vault only — choose the vault folder. Data stays in this browser; nothing is
            uploaded.
          </p>
        </div>
      </header>

      <p className="lede">
        Expected layout: <code>Projects/Account/*.md</code>, project folders with{' '}
        <code>_MoC.md</code>, Knowledge notes (<code>K …</code>), and dated item notes with
        todo/done/suspended tags.
      </p>

      <input
        ref={inputRef}
        type="file"
        multiple
        hidden
        onChange={(e) => onPick(e.target.files)}
        {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
      />

      <div className="home-actions">
        <button type="button" disabled={busy} onClick={() => inputRef.current?.click()}>
          {busy ? 'Importing…' : 'Choose vault folder'}
        </button>
      </div>

      {error && <p className="empty-hint">{error}</p>}

      {report && (
        <div className="shortcuts-card">
          <h2>Import result</h2>
          <ul>
            <li>{report.accounts} accounts</li>
            <li>{report.projects} projects</li>
            <li>{report.temi} temi</li>
            <li>{report.items} items</li>
            <li>{report.skipped} skipped</li>
          </ul>
          {report.warnings.length > 0 && (
            <p className="muted small">{report.warnings.slice(0, 5).join(' · ')}</p>
          )}
        </div>
      )}
    </div>
  )
}

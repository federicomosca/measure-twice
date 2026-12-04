import { useEffect, useRef } from 'react'
import { IconExport, IconImport } from './KindIcons'

type Props = {
  onExport: () => void
  onImport: () => void
  onClose: () => void
}

/** Modal for vault .b64 Export / Import (sidebar brand-nav). */
export function ImportExportDialog({ onExport, onImport, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal import-export-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-export-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="import-export-title">Import / Export</h2>
        <p className="muted small import-export-lead">
          Move this vault between PCs with a <code>.b64</code> dump (USB or
          file copy). Export downloads the dump; Import replaces the current
          vault from a dump file.
        </p>
        <div className="import-export-actions">
          <button
            type="button"
            className="ghost nav-icon-btn home-nav-icon import-export-action"
            onClick={onExport}
            title="Export vault (.b64)"
            aria-label="Export"
          >
            <IconExport />
            <span className="home-nav-label">Export</span>
          </button>
          <button
            type="button"
            className="ghost nav-icon-btn home-nav-icon import-export-action"
            onClick={onImport}
            title="Import vault (.b64)"
            aria-label="Import"
          >
            <IconImport />
            <span className="home-nav-label">Import</span>
          </button>
        </div>
        <div className="modal-actions">
          <button
            ref={closeRef}
            type="button"
            className="ghost"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

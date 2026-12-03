import { useState } from 'react'
import {
  loadUatFollowUpPref,
  saveUatFollowUpPref,
  type UatFollowUpPref,
} from '../lib/uatFollowUpPref'
import type { ThemeMode } from '../hooks/useTheme'

type Props = {
  onBack: () => void
  theme: ThemeMode
  onThemeChange: (mode: ThemeMode) => void
}

export function SettingsView({ onBack, theme, onThemeChange }: Props) {
  const [uatPref, setUatPref] = useState<UatFollowUpPref>(() => loadUatFollowUpPref())

  const setPref = (pref: UatFollowUpPref) => {
    saveUatFollowUpPref(pref)
    setUatPref(pref)
  }

  return (
    <div className="pane settings-pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Workspace
          </button>
          <h1>Settings</h1>
        </div>
      </header>

      <section className="moc-section" style={{ borderTop: 0, paddingTop: 0, marginTop: 0 }}>
        <h2>Appearance</h2>
        <p className="muted small">Light or dark theme for this browser.</p>
        <div className="settings-options">
          {(
            [
              { value: 'light' as ThemeMode, label: 'Light', hint: 'Bright workspace' },
              { value: 'dark' as ThemeMode, label: 'Dark', hint: 'Low-light workspace' },
            ] as const
          ).map((opt) => (
            <label
              key={opt.value}
              className={`settings-option ${theme === opt.value ? 'on' : ''}`}
            >
              <input
                type="radio"
                name="theme-pref"
                checked={theme === opt.value}
                onChange={() => onThemeChange(opt.value)}
              />
              <span>
                <strong>{opt.label}</strong>
                <span className="muted small">{opt.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className="moc-section">
        <h2>Lifecycle follow-up</h2>
        <p className="muted small">
          When you mark a Development item Done, MTCO can create “portare in ambiente
          di collaudo”. When you mark a UAT item Done, it can create “portare in
          ambiente di produzione”. Choose how that prompt behaves.
        </p>
        <div className="settings-options">
          {(
            [
              {
                value: 'ask' as const,
                label: 'Ask',
                hint: 'Prompt each time',
              },
              {
                value: 'always' as const,
                label: 'Always',
                hint: 'Create without asking',
              },
              {
                value: 'never' as const,
                label: 'Never',
                hint: 'Do not create or prompt',
              },
            ] as const
          ).map((opt) => (
            <label key={opt.value} className={`settings-option ${uatPref === opt.value ? 'on' : ''}`}>
              <input
                type="radio"
                name="uat-pref"
                checked={uatPref === opt.value}
                onChange={() => setPref(opt.value)}
              />
              <span>
                <strong>{opt.label}</strong>
                <span className="muted small">{opt.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className="moc-section">
        <h2>Data</h2>
        <p className="muted small">
          Workspace data stays in this browser only (sql.js / localStorage). Nothing
          is synced to the cloud. Export JSON or Markdown from Home when you need a
          USB copy.
        </p>
      </section>
    </div>
  )
}

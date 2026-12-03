import { useState } from 'react'
import {
  loadUatFollowUpPref,
  type UatFollowUpPref,
} from '../lib/uatFollowUpPref'

type Props = {
  prompt: string
  itemTitle: string
  onYes: (pref: UatFollowUpPref) => void
  onNo: (pref: UatFollowUpPref) => void
}

export function LifecycleFollowUpDialog({
  prompt,
  itemTitle,
  onYes,
  onNo,
}: Props) {
  const [pref, setPref] = useState<UatFollowUpPref>(() => loadUatFollowUpPref())

  return (
    <div className="modal-backdrop" role="presentation" onClick={() => onNo(pref)}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lifecycle-followup-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="lifecycle-followup-title">{prompt}</h2>
        <p className="muted small uat-followup-source">Completed: {itemTitle}</p>

        <fieldset className="uat-pref">
          <legend>Remember my choice</legend>
          {(
            [
              { value: 'ask', label: 'Ask' },
              { value: 'always', label: 'Always' },
              { value: 'never', label: 'Never' },
            ] as const
          ).map((opt) => (
            <label key={opt.value} className="check">
              <input
                type="radio"
                name="lifecycle-pref"
                checked={pref === opt.value}
                onChange={() => setPref(opt.value)}
              />
              {opt.label}
            </label>
          ))}
        </fieldset>

        <div className="modal-actions">
          <button type="button" className="ghost" onClick={() => onNo(pref)}>
            No
          </button>
          <button type="button" onClick={() => onYes(pref)}>
            Yes
          </button>
        </div>
      </div>
    </div>
  )
}

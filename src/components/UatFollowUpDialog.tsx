import { useState } from 'react'
import {
  loadUatFollowUpPref,
  type UatFollowUpPref,
} from '../lib/uatFollowUpPref'

type Props = {
  itemTitle: string
  onYes: (pref: UatFollowUpPref) => void
  onNo: (pref: UatFollowUpPref) => void
}

export function UatFollowUpDialog({ itemTitle, onYes, onNo }: Props) {
  const [pref, setPref] = useState<UatFollowUpPref>(() => loadUatFollowUpPref())

  return (
    <div className="modal-backdrop" role="presentation" onClick={() => onNo(pref)}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="uat-followup-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="uat-followup-title">Create a task to take this to UAT?</h2>
        <p className="muted small uat-followup-source">
          Completed: {itemTitle}
        </p>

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
                name="uat-pref"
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

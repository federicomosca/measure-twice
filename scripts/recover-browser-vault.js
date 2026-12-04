/**
 * Paste into Chrome/Edge DevTools Console on the Vite origin
 * (usually http://127.0.0.1:5173 — NOT localhost; origins differ).
 *
 * Downloads localStorage key mtco.sqlite.v5 as a .b64 file for
 * MTCO desktop Import / AppData restore. Not IndexedDB.
 */
;(() => {
  const key = 'mtco.sqlite.v5'
  const b = localStorage.getItem(key)
  if (!b) {
    alert(
      `Nessun vault per ${key} su questo origin (${location.origin}).\n` +
        'Apri lo stesso URL usato nei test (es. http://127.0.0.1:5173).',
    )
    return
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([b], { type: 'text/plain' }))
  a.download = `${key}.b64`
  a.click()
  console.log('MTCO: downloaded', a.download, 'chars=', b.length)
})()

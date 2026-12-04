# MTCO — Measure Twice Cut Once

App personale di lavoro (Slice 1): **Account → Progetto → Tema → Item**, con SQLite come source of truth. **UI in italiano.**

## Stack

- **Slice 1 (ora):** Vite + React + TypeScript + **sql.js** (SQLite WASM, `localStorage`) — per iterare in cloud/browser.
- **Target packaging:** **Windows first** (Tauri Windows o simile). Non richiesto per Slice 1; schema SQL + frontend React pronti per la shell desktop.
- In questo ambiente cloud manca WebKit/GTK → niente `tauri dev` Linux qui.

## Privacy / repo

- I **dati utente restano solo in locale** (browser o file SQLite su Windows).
- **Non** commitare vault Obsidian, DB, export personali o note reali.
- Nel repository GitHub va **solo il codice sorgente**.
- Seed incluso = **fittizio / non sensibile**.
- Trasferimento tra PC: **export + USB** (niente sync cloud in V1).
- Import vault Obsidian: **richiesto in V1**, non in Slice 1.

## Avvio

```bash
cd apps/mtco   # oppure /agent/mtco in cloud
npm install
npm run dev
```

Apri `http://127.0.0.1:5173`.

## Cosa funziona (Slice 1)

- Schema SQLite: `accounts`, `projects`, `temi`, `items` (`stage` + `status`)
- Seed demo non sensibile (include account interno)
- Navigazione albero + vista progetto (MoC) + editor item
- Crea account / progetto / tema / item
- Stato: da fare | fatto | sospeso; stadio: sviluppo | collaudo | produzione; priorità
- **Esporta Markdown** (download `.md`)
- Reimposta seed demo dalla home
- Scorciatoie: `Alt+K` tema, `Alt+I` item, `Alt+P` progetto, `Alt+A` account, `Alt+O` quick switcher (evita Ctrl/Cmd+O/P del browser)
- UI essenziale stile Obsidian (pannello Proprietà) + toggle tema **Chiaro/Scuro**

## Slice 2 (grafo)

- Home → **Grafo**: overview a livelli Account → Progetto → Tema → Item
- Colori item per stato; filtro Tutti / Da fare / Sospeso / Fatto
- Click su qualsiasi nodo per aprire l’entità

## Fuori scope ancora

Timer, cronologia 7 giorni, SAL (`Alt+S`), Lessons (`Alt+L`), vista pipeline, import Obsidian (V1), sync.

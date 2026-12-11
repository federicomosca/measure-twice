# Measure Twice

Personal local-first work app (**Account → Project → Tema → Item**). Product UI name: **Measure Twice**. GitHub: [`federicomosca/measure-twice`](https://github.com/federicomosca/measure-twice).

```bash
git clone https://github.com/federicomosca/measure-twice.git
cd measure-twice
```

## Stack

- Vite + React + TypeScript + **sql.js** (SQLite WASM).
- **Desktop packaging:** Tauri 2 — **Windows first** (MSI + NSIS). Browser/Vite remains fine for fast QA.
- Cloud Linux agents cannot build WebKit/GTK or Windows installers; Windows artifacts come from GitHub Actions on tag `v*`.

## Privacy / repo

- I **dati utente restano solo in locale** (browser `localStorage`, or `%APPDATA%\com.federicomosca.mtco\` on Windows desktop).
- **Non** commitare vault Obsidian, DB, export personali o note reali.
- Nel repository GitHub va **solo il codice sorgente**.
- Seed incluso = **fittizio / non sensibile**.
- Trasferimento tra PC: **export + USB** (niente sync cloud in V1).

## Avvio (browser)

```bash
npm install
npm run dev
```

Apri `http://127.0.0.1:5173`.

## Desktop (Windows)

```bash
npm install
npm run tauri:build   # on Windows: produces MSI + NSIS under src-tauri/target/release/bundle/
```

Release installers are attached to GitHub Releases when a `v*` tag is pushed (see `.github/workflows/release-windows.yml`).

## Cosa funziona (Slice 1)

- Schema SQLite: `accounts`, `projects`, `temi`, `items` (`stage` + `status`)
- Seed demo non sensibile (include account interno)
- Navigazione albero + vista progetto (MoC) + editor item
- Crea account / progetto / tema / item
- Stato: da fare | fatto | sospeso; stadio: sviluppo | collaudo | produzione; priorità
- **Esporta Markdown** (download `.md`)
- Reimposta seed demo dalla home
- Scorciatoie: `Alt+K` tema, `Alt+I` item, `Alt+P` Pickup, `Alt+A` account, `Alt+E` quick switcher; `Alt+←`/`Alt+→` back/forward; editor `Alt+B` checkbox, `Alt+U` ul, `Alt+O` ol, `Alt+↑`/`Alt+↓` sposta riga; nuovo progetto solo da icona sidebar
- UI essenziale stile Obsidian (pannello Proprietà) + toggle tema **Chiaro/Scuro**

## Slice 2 (grafo)

- Home → **Grafo**: overview a livelli Account → Progetto → Tema → Item
- Colori item per stato; filtro Tutti / Da fare / Sospeso / Fatto
- Click su qualsiasi nodo per aprire l’entità

## Fuori scope ancora

Timer, cronologia 7 giorni, SAL (`Alt+S`), Learn (`Alt+L`), vista pipeline, import Obsidian (V1), sync.

#!/usr/bin/env node
/**
 * LOCAL-ONLY vault seed. Writes base64 SQLite dump under os.tmpdir() (never the repo).
 * Do NOT commit output. Do NOT copy into apps/ or git.
 *
 * Usage:
 *   node scripts/seed-local-from-zip.mjs [/path/to/struttura-sanitized.zip]
 *
 * Zip extract works cross-platform:
 *   - Windows: PowerShell Expand-Archive
 *   - Unix: unzip when available, else PowerShell if present
 */
import { createRequire } from 'node:module'
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const initSqlJs = require('sql.js')
const { v4: uuid } = require('uuid')

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const zipDefault =
  '/cursor/stores/self/uploads/struttura-sanitized.zip'
const zipPath = process.argv[2] || zipDefault
const outPath =
  process.env.MTCO_SEED_OUT || path.join(os.tmpdir(), 'mtco-local-seed.b64')
const extractDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mtco-vault-'))

if (!fs.existsSync(zipPath)) {
  console.error('Zip not found:', zipPath)
  process.exit(1)
}

function commandExists(cmd) {
  const probe = process.platform === 'win32' ? 'where' : 'which'
  const r = spawnSync(probe, [cmd], { encoding: 'utf8' })
  return r.status === 0
}

/** Cross-platform unzip — no unzip.exe required on Windows. */
function extractZip(zip, dest) {
  const absZip = path.resolve(zip)
  const absDest = path.resolve(dest)

  if (process.platform === 'win32' || !commandExists('unzip')) {
    // PowerShell Expand-Archive (Windows / pwsh)
    const ps =
      process.platform === 'win32'
        ? commandExists('pwsh')
          ? 'pwsh'
          : 'powershell'
        : commandExists('pwsh')
          ? 'pwsh'
          : null
    if (!ps) {
      if (commandExists('unzip')) {
        execFileSync('unzip', ['-q', '-o', absZip, '-d', absDest], {
          stdio: 'inherit',
        })
        return 'unzip'
      }
      throw new Error(
        'No unzip tool found. On Windows install PowerShell, or add unzip to PATH.',
      )
    }
    execFileSync(
      ps,
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        `Expand-Archive -LiteralPath '${absZip.replace(/'/g, "''")}' -DestinationPath '${absDest.replace(/'/g, "''")}' -Force`,
      ],
      { stdio: 'inherit' },
    )
    return ps
  }

  execFileSync('unzip', ['-q', '-o', absZip, '-d', absDest], {
    stdio: 'inherit',
  })
  return 'unzip'
}

console.log('Extracting (local tmp only):', zipPath, '→', extractDir)
const extractor = extractZip(zipPath, extractDir)
console.log('Extracted with:', extractor)

function walk(dir, base = dir, acc = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name)
    const st = fs.statSync(full)
    if (st.isDirectory()) walk(full, base, acc)
    else if (/\.md$/i.test(name)) {
      acc.push({
        path: path.relative(base, full).replace(/\\/g, '/'),
        content: fs.readFileSync(full, 'utf8'),
      })
    }
  }
  return acc
}

const files = walk(extractDir)
console.log('Markdown files:', files.length)

// Minimal scrub (keep in sync with src/lib/scrubSecrets.ts intent)
function scrub(text) {
  return String(text)
    .replace(/\b(?:password|passwd|pwd|secret|api[_-]?key|token|bearer)\s*[:=]\s*\S+/gi, '[REDACTED]')
    .replace(/\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g, '[REDACTED]')
    .replace(/\bAKIA[0-9A-Z]{16}\b/g, '[REDACTED]')
}

const SCHEMA = fs.readFileSync(path.join(root, 'src/db/schema.ts'), 'utf8')
const schemaMatch = SCHEMA.match(/export const SCHEMA_SQL = `([\s\S]*?)`/)
if (!schemaMatch) {
  console.error('Could not read SCHEMA_SQL')
  process.exit(1)
}
const schemaSql = schemaMatch[1]

const wasmPath = path.join(root, 'node_modules/sql.js/dist/sql-wasm.wasm')
const SQL = await initSqlJs({
  locateFile: () => wasmPath,
})
const db = new SQL.Database()
db.run(schemaSql)

// Reuse browser import by spawning tsx against a tiny runner that uses project modules
const runner = `
import { readFileSync, writeFileSync } from 'node:fs'
import initSqlJs from 'sql.js'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const wasm = require.resolve('sql.js/dist/sql-wasm.wasm')
const files = JSON.parse(readFileSync(${JSON.stringify(path.join(extractDir, '_files.json'))}, 'utf8'))
import { SCHEMA_SQL } from '../src/db/schema.ts'
import { importObsidianVault } from '../src/db/obsidianImport.ts'
import * as client from '../src/db/client.ts'

const SQL = await initSqlJs({ locateFile: () => wasm })
const db = new SQL.Database()
db.run(SCHEMA_SQL)
// Monkey-patch client db
client.getDatabase = () => db
client.persistDatabase = () => {}
const report = importObsidianVault(files, { replace: true })
const b64 = Buffer.from(db.export()).toString('base64')
writeFileSync(${JSON.stringify(outPath)}, b64)
console.log(JSON.stringify(report))
`

fs.writeFileSync(
  path.join(extractDir, '_files.json'),
  JSON.stringify(
    files.map((f) => ({ ...f, content: scrub(f.content) })),
  ),
)

// Fallback inline importer if tsx unavailable — simple account/project MoC/item heuristic
function nowIso() {
  return new Date().toISOString().slice(0, 19)
}
function run(sql, params = {}) {
  db.run(sql, params)
}

const projectIdByKey = new Map()
const accountIdByName = new Map()
let accounts = 0
let projects = 0
let temi = 0
let items = 0

for (const f of files) {
  const p = f.path.replace(/\\/g, '/')
  if (!/\/Projects\//i.test(p) && !/^Projects\//i.test(p)) continue
  const rel = p.replace(/^.*\/Projects\//i, '').replace(/^Projects\//i, '')
  const parts = rel.split('/')
  if (parts.length === 2 && parts[1].startsWith('_') && parts[1].endsWith('.md')) {
    // MoC
    const folder = parts[0]
    const body = scrub(f.content)
    const accountMatch = body.match(/account:\s*["']?\[\[([^\]]+)\]\]/i)
    const fromFolder = folder.match(/^(.+?)\s+[-–—]\s+/)
    const accountName = (
      accountMatch?.[1] ||
      fromFolder?.[1] ||
      'Imported'
    ).trim()
    let accountId = accountIdByName.get(accountName)
    if (!accountId) {
      accountId = uuid()
      accountIdByName.set(accountName, accountId)
      run(
        `INSERT INTO accounts (id, name, active, notes, created_at) VALUES (?, ?, 1, '', ?)`,
        [accountId, accountName, nowIso()],
      )
      accounts += 1
    }
    const projectId = uuid()
    const name = folder.replace(/^_/, '')
    run(
      `INSERT INTO projects (id, account_id, name, summary, start_date, end_date, gitlab_url, created_at)
       VALUES (?, ?, ?, ?, NULL, NULL, NULL, ?)`,
      [projectId, accountId, name, scrub(body).slice(0, 4000), nowIso()],
    )
    projectIdByKey.set(folder, projectId)
    projects += 1
  }
}

const temaIdByFolder = new Map()
for (const f of files) {
  const p = f.path.replace(/\\/g, '/')
  const rel = p.replace(/^.*\/Projects\//i, '')
  const parts = rel.split('/')
  const file = parts[parts.length - 1] || ''
  if (parts.length < 3) continue
  if (!/^(_?K\s|K\s)/i.test(file)) continue
  const folder = parts[0]
  const projectId = projectIdByKey.get(folder)
  if (!projectId) continue
  const temaId = uuid()
  const title = file.replace(/\.md$/i, '').replace(/^_?K\s+/i, '').replace(/^\d{4}-\d{2}-\d{2}\s+\d{4}\s+/, '')
  const t = nowIso()
  run(
    `INSERT INTO temi (id, project_id, title, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [temaId, projectId, title || file, scrub(f.content).slice(0, 8000), t, t],
  )
  temaIdByFolder.set(parts.slice(0, -1).join('/'), temaId)
  temi += 1
}

for (const f of files) {
  const p = f.path.replace(/\\/g, '/')
  const rel = p.replace(/^.*\/Projects\//i, '')
  const parts = rel.split('/')
  const file = parts[parts.length - 1] || ''
  if (parts.length < 2) continue
  if (file.startsWith('_')) continue
  if (/^(_?K\s|K\s)/i.test(file)) continue
  const head = f.content.slice(0, 400)
  const hasStatus = /#(?:todo|done|suspended)\b/i.test(head) || /tags:[\s\S]{0,80}(?:todo|done|suspended)/i.test(head)
  if (!/^\d{4}-\d{2}-\d{2}/.test(file) && !hasStatus) continue
  const projectId = projectIdByKey.get(parts[0])
  if (!projectId) continue
  const temaId =
    parts.length >= 3 ? temaIdByFolder.get(parts.slice(0, -1).join('/')) || null : null
  const title = file.replace(/\.md$/i, '').replace(/^\d{4}-\d{2}-\d{2}\s+\d{4}\s+/, '')
  let status = 'todo'
  if (/#done\b/i.test(head) || /tags:[\s\S]*done/i.test(head)) status = 'done'
  if (/#suspended\b/i.test(head)) status = 'suspended'
  let stage = null
  if (/collaudo:\s*true/i.test(head)) stage = 'collaudo'
  else if (/produzione:\s*true/i.test(head)) stage = 'produzione'
  else if (/sviluppo:\s*true/i.test(head)) stage = 'sviluppo'
  const top = /top_priority:\s*true/i.test(head) ? 1 : 0
  const id = uuid()
  const t = nowIso()
  run(
    `INSERT INTO items (id, project_id, tema_id, title, body, status, stage, top_priority, start_at, end_at, due_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?)`,
    [
      id,
      projectId,
      temaId,
      title || file,
      scrub(f.content).slice(0, 20000),
      status,
      stage,
      top,
      t,
      t,
      t,
    ],
  )
  items += 1
}

const exported = db.export()
const b64 = Buffer.from(exported).toString('base64')
fs.writeFileSync(outPath, b64)
console.log(
  JSON.stringify({
    outPath,
    bytes: exported.length,
    accounts,
    projects,
    temi,
    items,
    note: 'LOCAL ONLY — do not commit or sync this file',
  }),
)

// cleanup extract (keep outPath)
fs.rmSync(extractDir, { recursive: true, force: true })
console.log('Removed temp extract dir. Seed dump is local-only at', outPath)

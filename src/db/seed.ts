import type { Database } from 'sql.js'

/** Fictional / non-sensitive demo data. Includes an internal account. */
export function seedDatabase(db: Database): void {
  const now = '2026-12-03T10:00:00'
  const day = (d: string, t = '09:00:00') => `${d}T${t}`

  db.run(
    `INSERT INTO accounts (id, name, active, notes, color, created_at) VALUES
      ('acc-nord', 'NORDCOOP', 1, 'Customer account — demo seed.', '#4f8f6e', :now),
      ('acc-blu', 'BLUFORGE', 1, 'Partner customer account.', '#3d6ea8', :now),
      ('acc-agri', 'AGRIVERDE', 1, '', '#c46a3a', :now),
      ('acc-int', 'INTERNAL', 1, 'Internal account (not a customer): tools, ISO, lab.', '#5c6b7a', :now)`,
    { ':now': now },
  )

  db.run(
    `INSERT INTO projects (id, account_id, name, summary, start_date, end_date, gitlab_url, hot, online, archived, created_at) VALUES
      ('prj-caa', 'acc-nord', 'Digital Campaign',
        'Campaign portal and digital channel integration.',
        '2026-09-01', NULL, 'https://gitlab.example.com/nordcoop/campagna-digitale', 0, 0, 0, :now),
      ('prj-crm', 'acc-blu', 'CRM Marketing',
        'Marketing module on Dynamics — discovery and demo.',
        '2026-12-01', NULL, NULL, 1, 0, 0, :now),
      ('prj-tim', 'acc-agri', 'TIM Integration',
        'Customer master sync toward TIM.',
        '2026-06-15', NULL, 'https://gitlab.example.com/agriverde/tim-sync', 0, 0, 0, :now),
      ('prj-iso', 'acc-int', 'ISO Certification',
        'Internal project: documentation and audit.',
        '2026-01-10', NULL, NULL, 0, 0, 0, :now)`,
    { ':now': now },
  )

  db.run(
    `INSERT INTO temi (id, project_id, title, notes, created_at, updated_at) VALUES
      ('tem-sess1', 'prj-crm', 'first session',
        'Kickoff and first tasks toward demo.', :c1, :c1),
      ('tem-uat', 'prj-caa', 'UAT prep',
        'Environment checklist and UAT scripts.', :c2, :c2),
      ('tem-mig', 'prj-caa', '365 migration', '', :c3, :c3),
      ('tem-sync', 'prj-tim', 'master-data sync sprint',
        'Field mapping and API retries.', :c4, :c4),
      ('tem-audit', 'prj-iso', 'audit prep',
        'Internal audit notes — fictional seed.', :c5, :c5)`,
    {
      ':c1': day('2026-12-03', '16:21:00'),
      ':c2': day('2026-11-20', '11:00:00'),
      ':c3': day('2026-11-05', '14:30:00'),
      ':c4': day('2026-10-15', '09:00:00'),
      ':c5': day('2026-11-01', '10:00:00'),
    },
  )

  type ItemRow = {
    id: string
    project_id: string
    tema_id: string | null
    title: string
    body: string
    status: string
    stage: string | null
    top_priority: number
    at: string
    updated?: string
  }

  const items: ItemRow[] = [
    {
      id: 'itm-mail',
      project_id: 'prj-crm',
      tema_id: 'tem-sess1',
      title: 'email server farm for new organization',
      body: 'Request organization creation and demo access.\n\nChecklist:\n- test environment\n- trial users',
      status: 'todo',
      stage: 'sviluppo',
      top_priority: 1,
      at: day('2026-12-03', '16:27:00'),
    },
    {
      id: 'itm-app',
      project_id: 'prj-crm',
      tema_id: 'tem-sess1',
      title: 'build CRM Marketing app shell',
      body: 'First navigable shell: account → project → tema → item.',
      status: 'todo',
      stage: 'sviluppo',
      top_priority: 1,
      at: day('2026-12-03', '16:27:00'),
      updated: day('2026-12-03', '16:40:00'),
    },
    {
      id: 'itm-demo',
      project_id: 'prj-crm',
      tema_id: 'tem-sess1',
      title: 'prepare customer demo',
      body: '',
      status: 'todo',
      stage: 'collaudo',
      top_priority: 0,
      at: day('2026-12-03', '16:28:00'),
    },
    {
      id: 'itm-uat-script',
      project_id: 'prj-caa',
      tema_id: 'tem-uat',
      title: 'write UAT test scripts',
      body: 'Cover login, campaign, and publishing.',
      status: 'done',
      stage: 'collaudo',
      top_priority: 0,
      at: day('2026-11-21', '10:00:00'),
      updated: day('2026-11-28', '17:00:00'),
    },
    {
      id: 'itm-uat-env',
      project_id: 'prj-caa',
      tema_id: 'tem-uat',
      title: 'align UAT environment',
      body: '',
      status: 'suspended',
      stage: 'collaudo',
      top_priority: 0,
      at: day('2026-11-22', '09:30:00'),
      updated: day('2026-11-25', '12:00:00'),
    },
    {
      id: 'itm-mig-plan',
      project_id: 'prj-caa',
      tema_id: 'tem-mig',
      title: '365 mailbox migration plan',
      body: 'Phases: inventory, pilot, cutover.',
      status: 'done',
      stage: 'produzione',
      top_priority: 0,
      at: day('2026-11-06', '15:00:00'),
      updated: day('2026-11-18', '11:00:00'),
    },
    {
      id: 'itm-loose',
      project_id: 'prj-caa',
      tema_id: null,
      title: 'update campaign MoC summary',
      body: 'Project-root item (no tema).',
      status: 'todo',
      stage: null,
      top_priority: 0,
      at: day('2026-12-01', '08:00:00'),
    },
    {
      id: 'itm-map',
      project_id: 'prj-tim',
      tema_id: 'tem-sync',
      title: 'map TIM master-data fields',
      body: 'Tax ID, VAT, legal address.',
      status: 'done',
      stage: 'produzione',
      top_priority: 0,
      at: day('2026-10-16', '10:00:00'),
      updated: day('2026-10-20', '16:00:00'),
    },
    {
      id: 'itm-retry',
      project_id: 'prj-tim',
      tema_id: 'tem-sync',
      title: 'handle TIM API retries',
      body: '',
      status: 'todo',
      stage: 'sviluppo',
      top_priority: 0,
      at: day('2026-10-18', '11:00:00'),
    },
    {
      id: 'itm-policy',
      project_id: 'prj-iso',
      tema_id: 'tem-audit',
      title: 'update internal security policy',
      body: 'Internal seed only — no real data.',
      status: 'todo',
      stage: 'sviluppo',
      top_priority: 0,
      at: day('2026-11-02', '09:00:00'),
    },
  ]

  const stmt = db.prepare(
    `INSERT INTO items (
      id, project_id, tema_id, title, body, status,
      stage, top_priority, source_item_id, start_at, end_at, due_at, created_at, updated_at
    ) VALUES (
      $id, $project_id, $tema_id, $title, $body, $status,
      $stage, $top_priority, NULL, $start_at, NULL, NULL, $created_at, $updated_at
    )`,
  )

  for (const item of items) {
    stmt.run({
      $id: item.id,
      $project_id: item.project_id,
      $tema_id: item.tema_id,
      $title: item.title,
      $body: item.body,
      $status: item.status,
      $stage: item.stage,
      $top_priority: item.top_priority,
      $start_at: item.at,
      $created_at: item.at,
      $updated_at: item.updated ?? item.at,
    })
  }
  stmt.free()
}

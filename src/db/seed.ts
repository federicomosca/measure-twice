import type { Database } from 'sql.js'

/** Dati demo fittizi / non sensibili. Include account interno. */
export function seedDatabase(db: Database): void {
  const now = '2026-12-03T10:00:00'
  const day = (d: string, t = '09:00:00') => `${d}T${t}`

  db.run(
    `INSERT INTO accounts (id, name, active, notes, created_at) VALUES
      ('acc-nord', 'NORDCOOP', 1, 'Account cliente — seed demo.', :now),
      ('acc-blu', 'BLUFORGE', 1, 'Account cliente partner.', :now),
      ('acc-agri', 'AGRIVERDE', 1, '', :now),
      ('acc-int', 'INTERNO', 1, 'Account interno (non cliente): tool, ISO, lab.', :now)`,
    { ':now': now },
  )

  db.run(
    `INSERT INTO projects (id, account_id, name, summary, start_date, end_date, gitlab_url, created_at) VALUES
      ('prj-caa', 'acc-nord', 'Campagna Digitale',
        'Portale campagna e integrazione canali digitali.',
        '2026-09-01', NULL, 'https://gitlab.example.com/nordcoop/campagna-digitale', :now),
      ('prj-crm', 'acc-blu', 'CRM Marketing',
        'Modulo marketing su Dynamics — discovery e demo.',
        '2026-12-01', NULL, NULL, :now),
      ('prj-tim', 'acc-agri', 'Integrazione TIM',
        'Sincronizzazione anagrafiche verso TIM.',
        '2026-06-15', NULL, 'https://gitlab.example.com/agriverde/tim-sync', :now),
      ('prj-iso', 'acc-int', 'Certificazione ISO',
        'Progetto interno: documentazione e audit.',
        '2026-01-10', NULL, NULL, :now)`,
    { ':now': now },
  )

  db.run(
    `INSERT INTO temi (id, project_id, title, notes, created_at) VALUES
      ('tem-sess1', 'prj-crm', 'prima sessione',
        'Kickoff e primi task verso demo.', :c1),
      ('tem-uat', 'prj-caa', 'preparazione UAT',
        'Checklist ambiente e script di collaudo.', :c2),
      ('tem-mig', 'prj-caa', 'migrazione 365', '', :c3),
      ('tem-sync', 'prj-tim', 'sprint sync anagrafiche',
        'Mapping campi e retry API.', :c4),
      ('tem-audit', 'prj-iso', 'preparazione audit',
        'Note interne per audit — seed fittizio.', :c5)`,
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
      title: 'inviare mail a server farm per nuova organization',
      body: 'Chiedere creazione organization e accessi demo.\n\nChecklist:\n- ambiente test\n- utenti di prova',
      status: 'todo',
      stage: 'sviluppo',
      top_priority: 1,
      at: day('2026-12-03', '16:27:00'),
    },
    {
      id: 'itm-app',
      project_id: 'prj-crm',
      tema_id: 'tem-sess1',
      title: 'creare app CRM Marketing in italiano',
      body: 'Prima shell navigabile: account → progetto → tema → item.',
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
      title: 'preparare demo per il cliente',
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
      title: 'scrivere script di collaudo UAT',
      body: 'Coprire login, campagna e pubblicazione.',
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
      title: 'allineare ambiente UAT',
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
      title: 'piano migrazione caselle 365',
      body: 'Fasi: inventario, pilot, cutover.',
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
      title: 'aggiornare riassunto MoC campagna',
      body: 'Item a radice progetto (senza tema).',
      status: 'todo',
      stage: null,
      top_priority: 0,
      at: day('2026-12-01', '08:00:00'),
    },
    {
      id: 'itm-map',
      project_id: 'prj-tim',
      tema_id: 'tem-sync',
      title: 'mappare campi anagrafica TIM',
      body: 'Codice fiscale, P.IVA, sede legale.',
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
      title: 'gestire retry su API TIM',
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
      title: 'aggiornare policy sicurezza interna',
      body: 'Solo seed interno — nessun dato reale.',
      status: 'todo',
      stage: 'sviluppo',
      top_priority: 0,
      at: day('2026-11-02', '09:00:00'),
    },
  ]

  const stmt = db.prepare(
    `INSERT INTO items (
      id, project_id, tema_id, title, body, status,
      stage, top_priority, start_at, end_at, due_at, created_at, updated_at
    ) VALUES (
      $id, $project_id, $tema_id, $title, $body, $status,
      $stage, $top_priority, $start_at, NULL, NULL, $created_at, $updated_at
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

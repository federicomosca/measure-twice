import { useEffect, useMemo, useState } from 'react'
import type { NavSelection, TreeAccount } from '../db/types'

type Props = {
  tree: TreeAccount[]
  selection: NavSelection
  onSelect: (sel: NavSelection) => void
  onCreateAccount: () => void
  onCreateProject: (accountId: string) => void
  onCreateTema: (projectId: string) => void
  onCreateItem: (projectId: string, temaId: string | null) => void
  theme: 'light' | 'dark'
  onToggleTheme: () => void
}

function statusDot(status: string): string {
  if (status === 'done') return 'dot done'
  if (status === 'suspended') return 'dot suspended'
  return 'dot todo'
}

function Chevron({ open }: { open: boolean }) {
  return <span className={`chevron ${open ? 'open' : ''}`}>▸</span>
}

function collectTreeIds(tree: TreeAccount[]): string[] {
  const ids: string[] = []
  for (const account of tree) {
    ids.push(account.id)
    for (const project of account.projects) {
      ids.push(project.id)
      for (const tema of project.temi) ids.push(tema.id)
    }
  }
  return ids
}

function collectAccountSubtreeIds(account: TreeAccount): string[] {
  const ids = [account.id]
  for (const project of account.projects) {
    ids.push(project.id)
    for (const tema of project.temi) ids.push(tema.id)
  }
  return ids
}

export function Sidebar({
  tree,
  selection,
  onSelect,
  onCreateAccount,
  onCreateProject,
  onCreateTema,
  onCreateItem,
  theme,
  onToggleTheme,
}: Props) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  // collapsed[id] === true means closed; undefined/false means open
  const expanded = (id: string) => collapsed[id] !== true

  const toggle = (id: string) => {
    setCollapsed((prev) => ({ ...prev, [id]: prev[id] !== true }))
  }

  const collapseIds = (ids: string[]) => {
    setCollapsed((prev) => {
      const next = { ...prev }
      for (const id of ids) next[id] = true
      return next
    })
  }

  const expandIds = (ids: string[]) => {
    setCollapsed((prev) => {
      const next = { ...prev }
      for (const id of ids) next[id] = false
      return next
    })
  }

  const collapseAll = () => collapseIds(collectTreeIds(tree))
  const expandAll = () => expandIds(collectTreeIds(tree))

  const collapseAccount = (account: TreeAccount) => {
    collapseIds(collectAccountSubtreeIds(account))
  }

  // Auto-expand ancestors of selection
  const autoExpandIds = useMemo(() => {
    const ids: string[] = []
    if (selection.kind === 'home' || selection.kind === 'graph') return ids
    for (const account of tree) {
      if (selection.kind === 'account' && selection.id === account.id) {
        ids.push(account.id)
      }
      for (const project of account.projects) {
        const underProject =
          (selection.kind === 'project' && selection.id === project.id) ||
          project.temi.some(
            (t) =>
              (selection.kind === 'tema' && selection.id === t.id) ||
              t.items.some((i) => selection.kind === 'item' && selection.id === i.id),
          ) ||
          project.looseItems.some(
            (i) => selection.kind === 'item' && selection.id === i.id,
          )
        if (underProject || (selection.kind === 'account' && selection.id === account.id)) {
          ids.push(account.id)
        }
        if (underProject) ids.push(project.id)
        for (const tema of project.temi) {
          if (
            (selection.kind === 'tema' && selection.id === tema.id) ||
            tema.items.some((i) => selection.kind === 'item' && selection.id === i.id)
          ) {
            ids.push(tema.id)
          }
        }
      }
    }
    return ids
  }, [selection, tree])

  useEffect(() => {
    if (!autoExpandIds.length) return
    setCollapsed((prev) => {
      const next = { ...prev }
      let changed = false
      for (const id of autoExpandIds) {
        if (next[id] === true) {
          next[id] = false
          changed = true
        }
      }
      return changed ? next : prev
    })
  }, [autoExpandIds])

  const isSel = (kind: NavSelection['kind'], id?: string) => {
    if (selection.kind !== kind) return false
    if (kind === 'home' || kind === 'graph') return true
    return 'id' in selection && selection.id === id
  }

  return (
    <aside className="sidebar">
      <div className="brand">
        <button
          type="button"
          className={`ghost ${isSel('home') ? 'active' : ''}`}
          style={{ flex: 1, justifyContent: 'flex-start', border: 0, padding: '0.1rem 0' }}
          onClick={() => onSelect({ kind: 'home' })}
        >
          <span className="brand-mark">MTCO</span>
        </button>
        <button
          type="button"
          className={`theme-toggle ${isSel('graph') ? 'active' : ''}`}
          onClick={() => onSelect({ kind: 'graph' })}
          title="Grafo"
        >
          Grafo
        </button>
        <button
          type="button"
          className="theme-toggle"
          onClick={onToggleTheme}
          title="Cambia tema"
        >
          {theme === 'light' ? 'Scuro' : 'Chiaro'}
        </button>
      </div>

      <div className="sidebar-toolbar">
        <span className="sidebar-label">Account</span>
        <div className="toolbar-actions">
          <button
            type="button"
            className="ghost tiny-label"
            onClick={collapseAll}
            title="Comprimi tutto l’albero"
          >
            Comprimi
          </button>
          <button
            type="button"
            className="ghost tiny-label"
            onClick={expandAll}
            title="Espandi tutto l’albero"
          >
            Espandi
          </button>
          <button type="button" className="ghost" onClick={onCreateAccount} title="Nuovo account">
            +
          </button>
        </div>
      </div>

      <nav className="tree">
        {tree.length === 0 && (
          <p className="empty-hint">Nessun account. Creane uno per iniziare.</p>
        )}
        {tree.map((account) => {
          const accountOpen = expanded(account.id)
          return (
            <div key={account.id} className="tree-account">
              <div className="tree-row">
                <button
                  type="button"
                  className="ghost tiny twisty"
                  title={accountOpen ? 'Comprimi' : 'Espandi'}
                  onClick={() => toggle(account.id)}
                >
                  <Chevron open={accountOpen} />
                </button>
                <button
                  type="button"
                  className={`tree-btn account ${isSel('account', account.id) ? 'active' : ''}`}
                  onClick={() => onSelect({ kind: 'account', id: account.id })}
                >
                  {account.name}
                </button>
                <button
                  type="button"
                  className="ghost tiny-label account-collapse"
                  title="Comprimi questo account"
                  onClick={() => collapseAccount(account)}
                >
                  ⊟
                </button>
                <button
                  type="button"
                  className="ghost tiny"
                  title="Nuovo progetto"
                  onClick={() => onCreateProject(account.id)}
                >
                  +
                </button>
              </div>

              {accountOpen &&
                account.projects.map((project) => {
                  const projectOpen = expanded(project.id)
                  return (
                    <div key={project.id} className="tree-project">
                      <div className="tree-row">
                        <button
                          type="button"
                          className="ghost tiny twisty"
                          title={projectOpen ? 'Comprimi' : 'Espandi'}
                          onClick={() => toggle(project.id)}
                        >
                          <Chevron open={projectOpen} />
                        </button>
                        <button
                          type="button"
                          className={`tree-btn project ${isSel('project', project.id) ? 'active' : ''}`}
                          onClick={() => onSelect({ kind: 'project', id: project.id })}
                        >
                          {project.name}
                        </button>
                        <button
                          type="button"
                          className="ghost tiny"
                          title="Nuovo tema"
                          onClick={() => onCreateTema(project.id)}
                        >
                          +
                        </button>
                      </div>

                      {projectOpen && (
                        <>
                          {project.temi.map((tema) => {
                            const temaOpen = expanded(tema.id)
                            return (
                              <div key={tema.id} className="tree-cluster">
                                <div className="tree-row">
                                  <button
                                    type="button"
                                    className="ghost tiny twisty"
                                    title={temaOpen ? 'Comprimi' : 'Espandi'}
                                    onClick={() => toggle(tema.id)}
                                  >
                                    <Chevron open={temaOpen} />
                                  </button>
                                  <button
                                    type="button"
                                    className={`tree-btn cluster ${isSel('tema', tema.id) ? 'active' : ''}`}
                                    onClick={() => onSelect({ kind: 'tema', id: tema.id })}
                                  >
                                    {tema.title}
                                  </button>
                                  <button
                                    type="button"
                                    className="ghost tiny"
                                    title="Nuovo item"
                                    onClick={() => onCreateItem(project.id, tema.id)}
                                  >
                                    +
                                  </button>
                                </div>
                                {temaOpen &&
                                  tema.items.map((item) => (
                                    <button
                                      key={item.id}
                                      type="button"
                                      className={`tree-btn item ${isSel('item', item.id) ? 'active' : ''}`}
                                      onClick={() => onSelect({ kind: 'item', id: item.id })}
                                    >
                                      <span className={statusDot(item.status)} />
                                      <span className="item-title">
                                        {item.top_priority ? '★ ' : ''}
                                        {item.title}
                                      </span>
                                    </button>
                                  ))}
                              </div>
                            )
                          })}

                          {project.looseItems.length > 0 && (
                            <div className="tree-cluster">
                              <div className="tree-loose-label">Quick Item</div>
                              {project.looseItems.map((item) => (
                                <button
                                  key={item.id}
                                  type="button"
                                  className={`tree-btn item ${isSel('item', item.id) ? 'active' : ''}`}
                                  onClick={() => onSelect({ kind: 'item', id: item.id })}
                                >
                                  <span className={statusDot(item.status)} />
                                  <span className="item-title">
                                    {item.top_priority ? '★ ' : ''}
                                    {item.title}
                                  </span>
                                </button>
                              ))}
                              <button
                                type="button"
                                className="tree-btn add-inline"
                                onClick={() => onCreateItem(project.id, null)}
                              >
                                + Quick Item
                              </button>
                            </div>
                          )}

                          {project.temi.length === 0 && project.looseItems.length === 0 && (
                            <button
                              type="button"
                              className="tree-btn add-inline nested"
                              onClick={() => onCreateItem(project.id, null)}
                            >
                              + Quick Item
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  )
                })}
            </div>
          )
        })}
      </nav>
    </aside>
  )
}

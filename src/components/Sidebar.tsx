import type { NavSelection, TreeAccount } from '../db/types'

type Props = {
  tree: TreeAccount[]
  selection: NavSelection
  onSelect: (sel: NavSelection) => void
  onCreateAccount: () => void
  onCreateProject: (accountId: string) => void
  onCreateTema: (projectId: string) => void
  onCreateItem: (projectId: string, temaId: string | null) => void
}

function statusDot(status: string): string {
  if (status === 'done') return 'dot done'
  if (status === 'suspended') return 'dot suspended'
  return 'dot todo'
}

export function Sidebar({
  tree,
  selection,
  onSelect,
  onCreateAccount,
  onCreateProject,
  onCreateTema,
  onCreateItem,
}: Props) {
  const isSel = (kind: NavSelection['kind'], id?: string) => {
    if (selection.kind !== kind) return false
    if (kind === 'home') return true
    return 'id' in selection && selection.id === id
  }

  return (
    <aside className="sidebar">
      <button
        type="button"
        className={`brand ${isSel('home') ? 'active' : ''}`}
        onClick={() => onSelect({ kind: 'home' })}
      >
        <span className="brand-mark">MTCO</span>
        <span className="brand-sub">Measure Twice</span>
      </button>

      <div className="sidebar-toolbar">
        <span className="sidebar-label">Account</span>
        <button type="button" className="ghost" onClick={onCreateAccount} title="Nuovo account">
          +
        </button>
      </div>

      <nav className="tree">
        {tree.length === 0 && (
          <p className="empty-hint">Nessun account. Creane uno per iniziare.</p>
        )}
        {tree.map((account) => (
          <div key={account.id} className="tree-account">
            <div className="tree-row">
              <button
                type="button"
                className={`tree-btn account ${isSel('account', account.id) ? 'active' : ''}`}
                onClick={() => onSelect({ kind: 'account', id: account.id })}
              >
                {account.name}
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

            {account.projects.map((project) => (
              <div key={project.id} className="tree-project">
                <div className="tree-row">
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

                {project.temi.map((tema) => (
                  <div key={tema.id} className="tree-cluster">
                    <div className="tree-row">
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
                    {tema.items.map((item) => (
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
                ))}

                {project.looseItems.length > 0 && (
                  <div className="tree-cluster">
                    <div className="tree-loose-label">senza tema</div>
                    {project.looseItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`tree-btn item ${isSel('item', item.id) ? 'active' : ''}`}
                        onClick={() => onSelect({ kind: 'item', id: item.id })}
                      >
                        <span className={statusDot(item.status)} />
                        <span className="item-title">{item.title}</span>
                      </button>
                    ))}
                    <button
                      type="button"
                      className="tree-btn add-inline"
                      onClick={() => onCreateItem(project.id, null)}
                    >
                      + item
                    </button>
                  </div>
                )}

                {project.temi.length === 0 && project.looseItems.length === 0 && (
                  <button
                    type="button"
                    className="tree-btn add-inline nested"
                    onClick={() => onCreateItem(project.id, null)}
                  >
                    + primo item
                  </button>
                )}
              </div>
            ))}
          </div>
        ))}
      </nav>
    </aside>
  )
}

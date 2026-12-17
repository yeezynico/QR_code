import type { User } from '../types'

interface AdminUserTableProps {
  title: string
  users: User[]
  classes: Map<number, string>
}

function AdminUserTable({ title, users, classes }: AdminUserTableProps) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Annuaire</p>
          <h2>{title}</h2>
        </div>
        <span className="panel-count">{users.length}</span>
      </div>
      {users.length === 0 ? (
        <p className="empty-state">Aucun compte à afficher.</p>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Nom</th>
                <th scope="col">E-mail</th>
                <th scope="col">Classe</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <th scope="row">{user.first_name} {user.last_name}</th>
                  <td>{user.email}</td>
                  <td>{user.class_id ? classes.get(user.class_id) ?? '—' : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default AdminUserTable

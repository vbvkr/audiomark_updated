import { useEffect, useState } from 'react'
import { usersAPI } from '../services/api'
import StatusBadge from '../components/common/StatusBadge'
import toast from 'react-hot-toast'
import { format } from 'date-fns'
import clsx from 'clsx'

export default function UserManagementPage() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [newUser, setNewUser] = useState({
    email: '', username: '', first_name: '', last_name: '',
    password: '', password_confirm: '', role: 'annotator'
  })
  const [creating, setCreating] = useState(false)

  const fetchUsers = () => {
    setLoading(true)
    const params = {}
    if (search) params.search = search
    if (roleFilter) params.role = roleFilter
    usersAPI.list(params)
      .then(({ data }) => setUsers(data.results || data))
      .catch(() => toast.error('Failed to load users'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchUsers() }, [search, roleFilter])

  const toggleActive = async (id, current) => {
    try {
      await usersAPI.toggleActive(id)
      setUsers(prev => prev.map(u => u.id === id ? { ...u, is_active: !current } : u))
      toast.success(`User ${current ? 'deactivated' : 'activated'}`)
    } catch { toast.error('Failed to update') }
  }

  const changeRole = async (id, role) => {
    try {
      await usersAPI.changeRole(id, role)
      setUsers(prev => prev.map(u => u.id === id ? { ...u, role } : u))
      toast.success('Role updated')
    } catch { toast.error('Failed to update role') }
  }

  const createUser = async (e) => {
    e.preventDefault()
    if (newUser.password !== newUser.password_confirm) {
      toast.error('Passwords do not match')
      return
    }
    setCreating(true)
    try {
      const { data } = await usersAPI.create(newUser)
      setUsers(prev => [data, ...prev])
      setShowModal(false)
      setNewUser({ email: '', username: '', first_name: '', last_name: '', password: '', password_confirm: '', role: 'annotator' })
      toast.success('User created successfully')
    } catch (err) {
      const data = err.response?.data
      toast.error(data ? Object.values(data).flat().join(' ') : 'Failed to create user')
    } finally { setCreating(false) }
  }

  return (
    <div className="space-y-5 fade-in">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white">User Management</h2>
          <p className="text-gray-400 text-sm mt-1">{users.length} users</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Add User
        </button>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <input className="input pl-10" placeholder="Search users…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="select w-auto min-w-36" value={roleFilter} onChange={e => setRoleFilter(e.target.value)}>
          <option value="">All roles</option>
          <option value="admin">Admin</option>
          <option value="reviewer">Reviewer</option>
          <option value="annotator">Annotator</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-2 border-accent-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-surface-600">
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">User</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Role</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Joined</th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-700">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-surface-700/40 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-accent-primary/20 border border-accent-primary/30 flex items-center justify-center text-accent-primary text-sm font-semibold flex-shrink-0">
                          {u.first_name?.[0] || u.email[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-200">{u.full_name || u.username}</p>
                          <p className="text-xs text-gray-500">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <select
                        className="text-xs bg-surface-700 border border-surface-500 text-gray-300 rounded-lg px-2 py-1"
                        value={u.role}
                        onChange={e => changeRole(u.id, e.target.value)}
                      >
                        <option value="annotator">Annotator</option>
                        <option value="reviewer">Reviewer</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="px-5 py-4">
                      <span className={clsx(
                        'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border',
                        u.is_active ? 'bg-green-500/15 text-green-400 border-green-500/20' : 'bg-gray-500/15 text-gray-400 border-gray-500/20'
                      )}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-gray-500">
                      {format(new Date(u.created_at), 'MMM d, yyyy')}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => toggleActive(u.id, u.is_active)}
                          className={clsx(
                            'text-xs px-3 py-1.5 rounded-lg border font-medium transition-all',
                            u.is_active
                              ? 'bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20'
                              : 'bg-green-500/10 border-green-500/30 text-green-400 hover:bg-green-500/20'
                          )}
                        >
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create user modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Create New User</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-500 hover:text-gray-300">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={createUser} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                {[['first_name','First Name'],['last_name','Last Name']].map(([k,l]) => (
                  <div key={k} className="field-group">
                    <label className="label">{l}</label>
                    <input className="input" value={newUser[k]} onChange={e => setNewUser(u => ({...u,[k]:e.target.value}))} required />
                  </div>
                ))}
              </div>
              {[['email','Email','email'],['username','Username','text']].map(([k,l,t]) => (
                <div key={k} className="field-group">
                  <label className="label">{l}</label>
                  <input type={t} className="input" value={newUser[k]} onChange={e => setNewUser(u => ({...u,[k]:e.target.value}))} required />
                </div>
              ))}
              <div className="field-group">
                <label className="label">Role</label>
                <select className="select" value={newUser.role} onChange={e => setNewUser(u => ({...u,role:e.target.value}))}>
                  <option value="annotator">Annotator</option>
                  <option value="reviewer">Reviewer</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              {[['password','Password'],['password_confirm','Confirm Password']].map(([k,l]) => (
                <div key={k} className="field-group">
                  <label className="label">{l}</label>
                  <input type="password" className="input" value={newUser[k]} onChange={e => setNewUser(u => ({...u,[k]:e.target.value}))} required />
                </div>
              ))}
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={creating} className="btn-primary flex-1 flex items-center justify-center gap-2">
                  {creating ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Creating…</> : 'Create User'}
                </button>
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

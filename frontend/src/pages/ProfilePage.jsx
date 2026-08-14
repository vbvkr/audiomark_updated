import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { authAPI } from '../services/api'
import StatusBadge from '../components/common/StatusBadge'
import toast from 'react-hot-toast'

export default function ProfilePage() {
  const { user, updateUser } = useAuth()
  const [form, setForm] = useState({ first_name: user?.first_name || '', last_name: user?.last_name || '', bio: user?.bio || '' })
  const [pwForm, setPwForm] = useState({ old_password: '', new_password: '', new_password_confirm: '' })
  const [saving, setSaving] = useState(false)
  const [changingPw, setChangingPw] = useState(false)

  const saveProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const { data } = await authAPI.updateMe(form)
      updateUser(data)
      toast.success('Profile updated')
    } catch { toast.error('Failed to update profile') }
    finally { setSaving(false) }
  }

  const changePassword = async (e) => {
    e.preventDefault()
    if (pwForm.new_password !== pwForm.new_password_confirm) {
      toast.error('Passwords do not match'); return
    }
    setChangingPw(true)
    try {
      await authAPI.changePassword(pwForm)
      toast.success('Password changed successfully')
      setPwForm({ old_password: '', new_password: '', new_password_confirm: '' })
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to change password')
    } finally { setChangingPw(false) }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 fade-in">
      <div>
        <h2 className="text-xl font-semibold text-white">Profile Settings</h2>
        <p className="text-gray-400 text-sm mt-1">Manage your account details and preferences</p>
      </div>

      {/* Profile header */}
      <div className="card p-6 flex items-center gap-5">
        <div className="w-16 h-16 rounded-2xl bg-accent-primary/20 border border-accent-primary/30 flex items-center justify-center text-accent-primary text-2xl font-bold">
          {user?.first_name?.[0] || user?.email?.[0]?.toUpperCase()}
        </div>
        <div>
          <h3 className="text-lg font-semibold text-white">
            {user?.first_name ? `${user.first_name} ${user.last_name}` : user?.username}
          </h3>
          <p className="text-gray-400 text-sm">{user?.email}</p>
          <div className="mt-1.5">
            <StatusBadge status={user?.role} />
          </div>
        </div>
      </div>

      {/* Edit profile */}
      <div className="card p-6">
        <h3 className="text-sm font-semibold text-gray-300 mb-4">Personal Information</h3>
        <form onSubmit={saveProfile} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {[['first_name','First Name'],['last_name','Last Name']].map(([k,l]) => (
              <div key={k} className="field-group">
                <label className="label">{l}</label>
                <input className="input" value={form[k]} onChange={e => setForm(f => ({...f,[k]:e.target.value}))} />
              </div>
            ))}
          </div>
          <div className="field-group">
            <label className="label">Bio</label>
            <textarea rows={3} className="input resize-none" placeholder="Tell us about yourself…"
              value={form.bio} onChange={e => setForm(f => ({...f,bio:e.target.value}))} />
          </div>
          <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
            {saving ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Saving…</> : 'Save Changes'}
          </button>
        </form>
      </div>

      {/* Change password */}
      <div className="card p-6">
        <h3 className="text-sm font-semibold text-gray-300 mb-4">Change Password</h3>
        <form onSubmit={changePassword} className="space-y-4">
          {[['old_password','Current Password'],['new_password','New Password'],['new_password_confirm','Confirm New Password']].map(([k,l]) => (
            <div key={k} className="field-group">
              <label className="label">{l}</label>
              <input type="password" className="input" placeholder="••••••••"
                value={pwForm[k]} onChange={e => setPwForm(f => ({...f,[k]:e.target.value}))} required />
            </div>
          ))}
          <button type="submit" disabled={changingPw} className="btn-secondary flex items-center gap-2">
            {changingPw ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Changing…</> : 'Change Password'}
          </button>
        </form>
      </div>

      {/* Account info */}
      <div className="card p-6">
        <h3 className="text-sm font-semibold text-gray-300 mb-4">Account Details</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          {[
            ['Username', user?.username],
            ['Email', user?.email],
            ['Role', user?.role],
            ['Account ID', `#${user?.id}`],
          ].map(([k,v]) => (
            <div key={k}>
              <p className="text-gray-500 text-xs mb-0.5">{k}</p>
              <p className="text-gray-200 capitalize">{v}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

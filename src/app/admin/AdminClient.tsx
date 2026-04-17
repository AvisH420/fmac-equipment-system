'use client'

import { useState, useCallback } from 'react'
import { Equipment, Profile, ActivityLog, Announcement } from '@/types'
import { formatDistanceToNow, format } from 'date-fns'
import {
  Plus, Trash2, Edit2, Check, X, Users, Package,
  ScrollText, Megaphone, AlertCircle, ChevronDown
} from 'lucide-react'
import clsx from 'clsx'

interface Props {
  initialEquipment: Equipment[]
  initialUsers: Profile[]
  initialLogs: ActivityLog[]
  initialAnnouncements: Announcement[]
  profile: Profile
}

type Tab = 'equipment' | 'users' | 'logs' | 'announcements'

const CATEGORIES = ['camera', 'lens', 'tripod', 'microphone', 'lighting', 'audio', 'stabilizer', 'storage', 'other']

export function AdminClient({ initialEquipment, initialUsers, initialLogs, initialAnnouncements }: Props) {
  const [tab, setTab] = useState<Tab>('equipment')
  const [equipment, setEquipment] = useState<Equipment[]>(initialEquipment)
  const [users, setUsers] = useState<Profile[]>(initialUsers)
  const [logs] = useState<ActivityLog[]>(initialLogs)
  const [announcements, setAnnouncements] = useState(initialAnnouncements)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Equipment form
  const [newEquip, setNewEquip] = useState({ name: '', category: 'camera' })
  const [editEquip, setEditEquip] = useState<Equipment | null>(null)
  const [equipLoading, setEquipLoading] = useState(false)

  // User form
  const [newUser, setNewUser] = useState({ username: '', password: '', role: 'user' })
  const [userLoading, setUserLoading] = useState(false)

  // Announcement form
  const [newAnn, setNewAnn] = useState({ title: '', body: '' })
  const [annLoading, setAnnLoading] = useState(false)

  function showSuccess(msg: string) {
    setSuccess(msg); setError('')
    setTimeout(() => setSuccess(''), 3000)
  }

  // ─── Equipment ───────────────────────────────────────────────────────────
  async function addEquipment() {
    if (!newEquip.name.trim()) return
    setEquipLoading(true)
    const res = await fetch('/api/admin/equipment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newEquip),
    })
    const data = await res.json()
    if (res.ok) {
      setEquipment(prev => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)))
      setNewEquip({ name: '', category: 'camera' })
      showSuccess('Equipment added')
    } else {
      setError(data.error)
    }
    setEquipLoading(false)
  }

  async function updateEquipment() {
    if (!editEquip) return
    setEquipLoading(true)
    const res = await fetch('/api/admin/equipment', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: editEquip.id, name: editEquip.name, category: editEquip.category }),
    })
    const data = await res.json()
    if (res.ok) {
      setEquipment(prev => prev.map(e => e.id === data.id ? data : e).sort((a, b) => a.name.localeCompare(b.name)))
      setEditEquip(null)
      showSuccess('Equipment updated')
    } else {
      setError(data.error)
    }
    setEquipLoading(false)
  }

  async function deleteEquipment(id: string) {
    if (!confirm('Delete this equipment?')) return
    const res = await fetch('/api/admin/equipment', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    if (res.ok) {
      setEquipment(prev => prev.filter(e => e.id !== id))
      showSuccess('Equipment deleted')
    }
  }

  async function overrideStatus(id: string) {
    const res = await fetch('/api/admin/equipment', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: 'available' }),
    })
    if (res.ok) {
      setEquipment(prev => prev.map(e => e.id === id ? { ...e, status: 'available', checked_out_by: null, purpose: null } : e))
      showSuccess('Status overridden')
    }
  }

  // ─── Users ───────────────────────────────────────────────────────────────
  async function addUser() {
    if (!newUser.username.trim() || !newUser.password) return
    setUserLoading(true)
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newUser),
    })
    const data = await res.json()
    if (res.ok) {
      const res2 = await fetch('/api/admin/users')
      const users2 = await res2.json()
      setUsers(users2)
      setNewUser({ username: '', password: '', role: 'user' })
      showSuccess(`User "${newUser.username}" created`)
    } else {
      setError(data.error)
    }
    setUserLoading(false)
  }

  async function deleteUser(id: string, username: string) {
    if (!confirm(`Delete user "${username}"?`)) return
    const res = await fetch('/api/admin/users', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    if (res.ok) {
      setUsers(prev => prev.filter(u => u.id !== id))
      showSuccess('User deleted')
    }
  }

  // ─── Announcements ───────────────────────────────────────────────────────
  async function postAnnouncement() {
    if (!newAnn.title.trim() || !newAnn.body.trim()) return
    setAnnLoading(true)
    const res = await fetch('/api/announcements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newAnn),
    })
    const data = await res.json()
    if (res.ok) {
      setAnnouncements(prev => [{ ...data, created_by_username: 'you' }, ...prev])
      setNewAnn({ title: '', body: '' })
      showSuccess('Announcement posted')
    } else {
      setError(data.error)
    }
    setAnnLoading(false)
  }

  async function deleteAnnouncement(id: string) {
    const res = await fetch('/api/announcements', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    if (res.ok) {
      setAnnouncements(prev => prev.filter(a => a.id !== id))
      showSuccess('Announcement deleted')
    }
  }

  const tabs: { id: Tab; label: string; icon: React.ElementType; count?: number }[] = [
    { id: 'equipment', label: 'Equipment', icon: Package, count: equipment.length },
    { id: 'users', label: 'Users', icon: Users, count: users.length },
    { id: 'logs', label: 'Activity Logs', icon: ScrollText, count: logs.length },
    { id: 'announcements', label: 'Announcements', icon: Megaphone, count: announcements.length },
  ]

  return (
    <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-lg font-semibold">Admin Panel</h1>
        <p className="text-sm text-subtle mt-0.5">Manage equipment, users, and announcements</p>
      </div>

      {/* Toast */}
      {(success || error) && (
        <div className={clsx(
          'flex items-center gap-2 text-sm rounded-lg px-4 py-3 mb-4 animate-slide-up',
          success ? 'bg-green-500/10 border border-green-500/20 text-green-400' : 'bg-red-500/10 border border-red-500/20 text-red-400'
        )}>
          {error && <AlertCircle className="w-4 h-4 flex-shrink-0" />}
          {success || error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border mb-6">
        {tabs.map(({ id, label, icon: Icon, count }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={clsx(
              'flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px',
              tab === id
                ? 'border-accent text-white'
                : 'border-transparent text-muted hover:text-subtle'
            )}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
            {count !== undefined && (
              <span className="text-xs bg-surface-3 text-subtle px-1.5 py-0.5 rounded-full">{count}</span>
            )}
          </button>
        ))}
      </div>

      {/* ─── Equipment Tab ─────────────────────────────────────────────────── */}
      {tab === 'equipment' && (
        <div className="space-y-4 animate-fade-in">
          {/* Add form */}
          <div className="card p-4">
            <h2 className="text-sm font-medium mb-3">Add Equipment</h2>
            <div className="flex gap-2">
              <input
                value={newEquip.name}
                onChange={e => setNewEquip(p => ({ ...p, name: e.target.value }))}
                onKeyDown={e => e.key === 'Enter' && addEquipment()}
                placeholder="Equipment name"
                className="flex-1 bg-surface-2 border border-border rounded-lg px-3 py-2 text-sm text-white placeholder-muted focus:outline-none focus:border-white/20 transition-colors"
              />
              <select
                value={newEquip.category}
                onChange={e => setNewEquip(p => ({ ...p, category: e.target.value }))}
                className="bg-surface-2 border border-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-white/20 transition-colors"
              >
                {CATEGORIES.map(c => <option key={c} value={c} className="bg-surface-2 capitalize">{c}</option>)}
              </select>
              <button
                onClick={addEquipment}
                disabled={!newEquip.name.trim() || equipLoading}
                className="flex items-center gap-1.5 bg-accent hover:bg-orange-500 disabled:opacity-40 text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>
          </div>

          {/* Equipment list */}
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left text-xs text-muted font-medium uppercase tracking-wider px-4 py-3">Name</th>
                  <th className="text-left text-xs text-muted font-medium uppercase tracking-wider px-4 py-3">Category</th>
                  <th className="text-left text-xs text-muted font-medium uppercase tracking-wider px-4 py-3">Status</th>
                  <th className="text-left text-xs text-muted font-medium uppercase tracking-wider px-4 py-3">Checked Out By</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {equipment.map(item => (
                  <tr key={item.id} className="border-b border-border last:border-0 hover:bg-surface-2/50 transition-colors">
                    <td className="px-4 py-3">
                      {editEquip?.id === item.id ? (
                        <input
                          value={editEquip.name}
                          onChange={e => setEditEquip(p => p ? { ...p, name: e.target.value } : null)}
                          className="bg-surface-3 border border-border rounded px-2 py-1 text-sm text-white focus:outline-none w-full"
                        />
                      ) : (
                        <span className="text-white font-medium">{item.name}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {editEquip?.id === item.id ? (
                        <select
                          value={editEquip.category}
                          onChange={e => setEditEquip(p => p ? { ...p, category: e.target.value as Equipment['category'] } : null)}
                          className="bg-surface-3 border border-border rounded px-2 py-1 text-sm text-white focus:outline-none"
                        >
                          {CATEGORIES.map(c => <option key={c} value={c} className="bg-surface-2">{c}</option>)}
                        </select>
                      ) : (
                        <span className="text-subtle capitalize">{item.category}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={clsx(
                        'text-xs px-2 py-0.5 rounded-full',
                        item.status === 'available' ? 'status-available' : 'status-checked-out'
                      )}>
                        {item.status === 'available' ? 'Available' : 'Checked Out'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-subtle font-mono text-xs">
                      {item.checked_out_by_username || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {item.status === 'checked_out' && (
                          <button
                            onClick={() => overrideStatus(item.id)}
                            title="Force return"
                            className="text-xs text-orange-400 hover:text-orange-300 px-2 py-1 hover:bg-surface-3 rounded transition-colors"
                          >
                            Override
                          </button>
                        )}
                        {editEquip?.id === item.id ? (
                          <>
                            <button onClick={updateEquipment} disabled={equipLoading} className="p-1.5 hover:bg-surface-3 rounded text-green-400 transition-colors">
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => setEditEquip(null)} className="p-1.5 hover:bg-surface-3 rounded text-muted transition-colors">
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button onClick={() => setEditEquip(item)} className="p-1.5 hover:bg-surface-3 rounded text-muted hover:text-subtle transition-colors">
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => deleteEquipment(item.id)} className="p-1.5 hover:bg-surface-3 rounded text-muted hover:text-red-400 transition-colors">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── Users Tab ─────────────────────────────────────────────────────── */}
      {tab === 'users' && (
        <div className="space-y-4 animate-fade-in">
          <div className="card p-4">
            <h2 className="text-sm font-medium mb-3">Create User Account</h2>
            <div className="flex gap-2 flex-wrap">
              <input
                value={newUser.username}
                onChange={e => setNewUser(p => ({ ...p, username: e.target.value }))}
                placeholder="Username"
                className="flex-1 min-w-32 bg-surface-2 border border-border rounded-lg px-3 py-2 text-sm text-white placeholder-muted focus:outline-none focus:border-white/20 transition-colors"
              />
              <input
                type="password"
                value={newUser.password}
                onChange={e => setNewUser(p => ({ ...p, password: e.target.value }))}
                placeholder="Password (min 6 chars)"
                className="flex-1 min-w-40 bg-surface-2 border border-border rounded-lg px-3 py-2 text-sm text-white placeholder-muted focus:outline-none focus:border-white/20 transition-colors"
              />
              <select
                value={newUser.role}
                onChange={e => setNewUser(p => ({ ...p, role: e.target.value }))}
                className="bg-surface-2 border border-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-white/20 transition-colors"
              >
                <option value="user" className="bg-surface-2">User</option>
                <option value="admin" className="bg-surface-2">Admin</option>
              </select>
              <button
                onClick={addUser}
                disabled={!newUser.username.trim() || !newUser.password || userLoading}
                className="flex items-center gap-1.5 bg-accent hover:bg-orange-500 disabled:opacity-40 text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Create
              </button>
            </div>
          </div>

          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left text-xs text-muted font-medium uppercase tracking-wider px-4 py-3">Username</th>
                  <th className="text-left text-xs text-muted font-medium uppercase tracking-wider px-4 py-3">Role</th>
                  <th className="text-left text-xs text-muted font-medium uppercase tracking-wider px-4 py-3">Joined</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id} className="border-b border-border last:border-0 hover:bg-surface-2/50 transition-colors">
                    <td className="px-4 py-3 font-mono text-sm text-white">{u.username}</td>
                    <td className="px-4 py-3">
                      <span className={clsx(
                        'text-xs px-2 py-0.5 rounded-full',
                        u.role === 'admin'
                          ? 'bg-accent/10 text-accent border border-accent/20'
                          : 'bg-surface-3 text-subtle border border-border'
                      )}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-subtle text-xs">
                      {format(new Date(u.created_at), 'MMM d, yyyy')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => deleteUser(u.id, u.username)}
                        className="p-1.5 hover:bg-surface-3 rounded text-muted hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── Logs Tab ──────────────────────────────────────────────────────── */}
      {tab === 'logs' && (
        <div className="animate-fade-in">
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left text-xs text-muted font-medium uppercase tracking-wider px-4 py-3">Action</th>
                  <th className="text-left text-xs text-muted font-medium uppercase tracking-wider px-4 py-3">Equipment</th>
                  <th className="text-left text-xs text-muted font-medium uppercase tracking-wider px-4 py-3">User</th>
                  <th className="text-left text-xs text-muted font-medium uppercase tracking-wider px-4 py-3">Purpose</th>
                  <th className="text-left text-xs text-muted font-medium uppercase tracking-wider px-4 py-3">Time</th>
                </tr>
              </thead>
              <tbody>
                {logs.map(log => (
                  <tr key={log.id} className="border-b border-border last:border-0 hover:bg-surface-2/50 transition-colors">
                    <td className="px-4 py-3">
                      <span className={clsx(
                        'text-xs px-2 py-0.5 rounded-full font-medium',
                        log.action === 'checkout' ? 'status-checked-out' : 'status-available'
                      )}>
                        {log.action === 'checkout' ? 'Checkout' : 'Return'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-white font-medium">{log.equipment_name}</td>
                    <td className="px-4 py-3 font-mono text-subtle text-xs">{log.username}</td>
                    <td className="px-4 py-3 text-subtle text-xs italic max-w-xs truncate">
                      {log.purpose || '—'}
                    </td>
                    <td className="px-4 py-3 text-muted text-xs">
                      {formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-muted text-sm">No activity yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── Announcements Tab ─────────────────────────────────────────────── */}
      {tab === 'announcements' && (
        <div className="space-y-4 animate-fade-in">
          <div className="card p-4">
            <h2 className="text-sm font-medium mb-3">Post Announcement</h2>
            <div className="space-y-2">
              <input
                value={newAnn.title}
                onChange={e => setNewAnn(p => ({ ...p, title: e.target.value }))}
                placeholder="Title"
                className="w-full bg-surface-2 border border-border rounded-lg px-3 py-2 text-sm text-white placeholder-muted focus:outline-none focus:border-white/20 transition-colors"
              />
              <textarea
                value={newAnn.body}
                onChange={e => setNewAnn(p => ({ ...p, body: e.target.value }))}
                placeholder="Announcement body…"
                rows={3}
                className="w-full bg-surface-2 border border-border rounded-lg px-3 py-2 text-sm text-white placeholder-muted focus:outline-none focus:border-white/20 transition-colors resize-none"
              />
              <button
                onClick={postAnnouncement}
                disabled={!newAnn.title.trim() || !newAnn.body.trim() || annLoading}
                className="flex items-center gap-1.5 bg-accent hover:bg-orange-500 disabled:opacity-40 text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors"
              >
                <Megaphone className="w-4 h-4" />
                Post
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {announcements.map(ann => (
              <div key={ann.id} className="card p-4 flex items-start gap-3">
                <div className="flex-1">
                  <p className="text-sm font-medium text-white">{ann.title}</p>
                  <p className="text-sm text-subtle mt-1 leading-relaxed">{ann.body}</p>
                  <p className="text-xs text-muted mt-2">
                    {formatDistanceToNow(new Date(ann.created_at), { addSuffix: true })}
                    {ann.created_by_username && ` · by ${ann.created_by_username}`}
                  </p>
                </div>
                <button
                  onClick={() => deleteAnnouncement(ann.id)}
                  className="p-1.5 hover:bg-surface-3 rounded text-muted hover:text-red-400 transition-colors flex-shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            {announcements.length === 0 && (
              <p className="text-center text-muted text-sm py-8">No announcements posted yet.</p>
            )}
          </div>
        </div>
      )}
    </main>
  )
}

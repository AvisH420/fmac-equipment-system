'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Equipment, Announcement, Profile } from '@/types'
import { EquipmentCard } from '@/components/EquipmentCard'
import { formatDistanceToNow } from 'date-fns'
import { Search, Megaphone, Package, Layers } from 'lucide-react'
import clsx from 'clsx'

interface Props {
  initialEquipment: Equipment[]
  announcements: Announcement[]
  profile: Profile
}

const CATEGORIES = ['all', 'camera', 'lens', 'tripod', 'microphone', 'lighting', 'audio', 'stabilizer', 'storage', 'other']

export function DashboardClient({ initialEquipment, announcements, profile }: Props) {
  const [equipment, setEquipment] = useState<Equipment[]>(initialEquipment)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'checked_out'>('all')
  const supabase = createClient()

  const refreshEquipment = useCallback(async () => {
    const { data } = await supabase
      .from('equipment_with_usernames')
      .select('*')
      .order('name')
    if (data) setEquipment(data)
  }, [supabase])

  // Real-time subscription
  useEffect(() => {
    const channel = supabase
      .channel('equipment-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'equipment' }, refreshEquipment)
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [supabase, refreshEquipment])

  async function handleCheckout(id: string, purpose: string) {
    await fetch('/api/equipment/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ equipment_id: id, purpose }),
    })
    await refreshEquipment()
  }

  async function handleReturn(id: string) {
    await fetch('/api/equipment/return', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ equipment_id: id }),
    })
    await refreshEquipment()
  }

  const filtered = equipment.filter(item => {
    const matchSearch = item.name.toLowerCase().includes(search.toLowerCase())
    const matchCat = category === 'all' || item.category === category
    const matchStatus = statusFilter === 'all' || item.status === statusFilter
    return matchSearch && matchCat && matchStatus
  })

  const available = equipment.filter(e => e.status === 'available').length
  const checkedOut = equipment.filter(e => e.status === 'checked_out').length

  return (
    <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6">
      <div className="flex gap-6">
        {/* Main content */}
        <div className="flex-1 min-w-0">
          {/* Stats row */}
          <div className="flex items-center gap-4 mb-6">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse-dot" />
              <span className="text-sm text-subtle"><span className="text-white font-medium">{available}</span> available</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-orange-400" />
              <span className="text-sm text-subtle"><span className="text-white font-medium">{checkedOut}</span> checked out</span>
            </div>
            <span className="text-muted text-sm ml-auto">{equipment.length} total items</span>
          </div>

          {/* Filters */}
          <div className="flex flex-col gap-3 mb-5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search equipment…"
                className="w-full bg-surface-1 border border-border rounded-lg pl-9 pr-4 py-2 text-sm text-white placeholder-muted focus:outline-none focus:border-white/20 transition-colors"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {/* Status filter */}
              {(['all', 'available', 'checked_out'] as const).map(s => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={clsx(
                    'px-3 py-1 rounded-full text-xs font-medium transition-colors',
                    statusFilter === s
                      ? 'bg-white/10 text-white'
                      : 'text-muted hover:text-subtle'
                  )}
                >
                  {s === 'all' ? 'All' : s === 'available' ? 'Available' : 'Checked Out'}
                </button>
              ))}
              <div className="w-px h-5 bg-border self-center mx-1" />
              {/* Category filter */}
              {CATEGORIES.map(cat => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={clsx(
                    'px-3 py-1 rounded-full text-xs capitalize transition-colors',
                    category === cat
                      ? 'bg-surface-3 text-white border border-white/10'
                      : 'text-muted hover:text-subtle'
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Equipment grid */}
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Package className="w-10 h-10 text-muted mb-3" />
              <p className="text-subtle text-sm">No equipment found</p>
              {search && <p className="text-muted text-xs mt-1">Try a different search term</p>}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filtered.map(item => (
                <EquipmentCard
                  key={item.id}
                  item={item}
                  currentUserId={profile.id}
                  isAdmin={profile.role === 'admin'}
                  onCheckout={handleCheckout}
                  onReturn={handleReturn}
                />
              ))}
            </div>
          )}
        </div>

        {/* Sidebar — announcements */}
        <aside className="w-72 flex-shrink-0 hidden lg:block">
          <div className="card p-4 sticky top-20">
            <div className="flex items-center gap-2 mb-4">
              <Megaphone className="w-4 h-4 text-accent" />
              <h2 className="text-sm font-medium">Announcements</h2>
            </div>
            {announcements.length === 0 ? (
              <p className="text-xs text-muted">No announcements yet.</p>
            ) : (
              <div className="space-y-3">
                {announcements.map(ann => (
                  <div key={ann.id} className="border-b border-border last:border-0 pb-3 last:pb-0">
                    <p className="text-sm font-medium text-white leading-snug">{ann.title}</p>
                    <p className="text-xs text-subtle mt-1 leading-relaxed">{ann.body}</p>
                    <p className="text-xs text-muted mt-2">
                      {formatDistanceToNow(new Date(ann.created_at), { addSuffix: true })}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </main>
  )
}

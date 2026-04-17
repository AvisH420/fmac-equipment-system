'use client'

import { useState } from 'react'
import { Equipment } from '@/types'
import { formatDistanceToNow } from 'date-fns'
import { Camera, Mic, SlidersHorizontal, Zap, HardDrive, CirclePlay, Package, MoreHorizontal, CheckCircle, RotateCcw } from 'lucide-react'
import clsx from 'clsx'

const categoryIcons: Record<string, React.ElementType> = {
  camera: Camera,
  lens: CirclePlay,
  tripod: SlidersHorizontal,
  microphone: Mic,
  lighting: Zap,
  audio: Mic,
  stabilizer: SlidersHorizontal,
  storage: HardDrive,
  other: Package,
}

interface EquipmentCardProps {
  item: Equipment
  currentUserId: string
  isAdmin: boolean
  onCheckout: (id: string, purpose: string) => Promise<void>
  onReturn: (id: string) => Promise<void>
}

export function EquipmentCard({ item, currentUserId, isAdmin, onCheckout, onReturn }: EquipmentCardProps) {
  const [showCheckout, setShowCheckout] = useState(false)
  const [purpose, setPurpose] = useState('')
  const [loading, setLoading] = useState(false)

  const Icon = categoryIcons[item.category] || Package
  const isAvailable = item.status === 'available'
  const isMyItem = item.checked_out_by === currentUserId
  const canReturn = isMyItem || isAdmin

  async function handleCheckout() {
    if (!purpose.trim()) return
    setLoading(true)
    await onCheckout(item.id, purpose.trim())
    setPurpose('')
    setShowCheckout(false)
    setLoading(false)
  }

  async function handleReturn() {
    setLoading(true)
    await onReturn(item.id)
    setLoading(false)
  }

  return (
    <div className={clsx(
      'card p-4 flex flex-col gap-3 transition-all duration-200 hover:border-white/10 animate-fade-in',
      !isAvailable && 'opacity-90'
    )}>
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className={clsx(
            'flex items-center justify-center w-8 h-8 rounded-lg',
            isAvailable ? 'bg-surface-3' : 'bg-surface-2'
          )}>
            <Icon className={clsx('w-4 h-4', isAvailable ? 'text-subtle' : 'text-muted')} />
          </div>
          <div>
            <p className="text-sm font-medium text-white leading-tight">{item.name}</p>
            <p className="text-xs text-muted capitalize mt-0.5">{item.category}</p>
          </div>
        </div>
        <span className={clsx(
          'text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0',
          isAvailable ? 'status-available' : 'status-checked-out'
        )}>
          {isAvailable ? 'Available' : 'Out'}
        </span>
      </div>

      {/* Checked out info */}
      {!isAvailable && (
        <div className="bg-surface-2 rounded-lg p-3 space-y-1.5">
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted">By</span>
            <span className="text-xs font-mono text-subtle">{item.checked_out_by_username}</span>
            {isMyItem && <span className="text-xs text-accent">(you)</span>}
          </div>
          {item.purpose && (
            <p className="text-xs text-subtle italic">"{item.purpose}"</p>
          )}
          {item.checkout_at && (
            <p className="text-xs text-muted">
              {formatDistanceToNow(new Date(item.checkout_at), { addSuffix: true })}
            </p>
          )}
        </div>
      )}

      {/* Checkout form */}
      {showCheckout && (
        <div className="space-y-2 animate-slide-up">
          <input
            autoFocus
            value={purpose}
            onChange={e => setPurpose(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleCheckout()}
            placeholder="Purpose (e.g. short film shoot)"
            className="w-full bg-surface-2 border border-border rounded-lg px-3 py-2 text-xs text-white placeholder-muted focus:outline-none focus:border-accent/50 transition-colors"
          />
          <div className="flex gap-2">
            <button
              onClick={handleCheckout}
              disabled={!purpose.trim() || loading}
              className="flex-1 bg-accent hover:bg-orange-500 disabled:opacity-40 text-white text-xs font-medium rounded-md px-3 py-1.5 transition-colors"
            >
              {loading ? 'Checking out…' : 'Confirm'}
            </button>
            <button
              onClick={() => { setShowCheckout(false); setPurpose('') }}
              className="px-3 py-1.5 text-xs text-subtle hover:text-white bg-surface-2 hover:bg-surface-3 rounded-md transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Actions */}
      {!showCheckout && (
        <div className="flex gap-2">
          {isAvailable && (
            <button
              onClick={() => setShowCheckout(true)}
              className="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium bg-surface-2 hover:bg-accent/10 hover:text-accent border border-border hover:border-accent/30 rounded-md px-3 py-1.5 transition-all"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              Check Out
            </button>
          )}
          {!isAvailable && canReturn && (
            <button
              onClick={handleReturn}
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium bg-surface-2 hover:bg-surface-3 border border-border rounded-md px-3 py-1.5 transition-colors disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {loading ? 'Returning…' : 'Return'}
            </button>
          )}
          {!isAvailable && !canReturn && (
            <span className="flex-1 text-xs text-muted text-center py-1.5">
              Checked out by another member
            </span>
          )}
        </div>
      )}
    </div>
  )
}

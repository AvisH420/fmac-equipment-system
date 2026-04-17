export type Role = 'admin' | 'user'

export type EquipmentStatus = 'available' | 'checked_out'

export type EquipmentCategory =
  | 'camera'
  | 'lens'
  | 'tripod'
  | 'microphone'
  | 'lighting'
  | 'audio'
  | 'stabilizer'
  | 'storage'
  | 'other'

export interface Profile {
  id: string
  username: string
  role: Role
  created_at: string
}

export interface Equipment {
  id: string
  name: string
  category: EquipmentCategory
  status: EquipmentStatus
  checked_out_by: string | null
  checked_out_by_username?: string | null
  purpose: string | null
  checkout_at: string | null
  return_at: string | null
  created_at: string
  updated_at: string
}

export interface ActivityLog {
  id: string
  equipment_id: string
  equipment_name: string
  user_id: string
  username: string
  action: 'checkout' | 'return'
  purpose: string | null
  created_at: string
}

export interface Announcement {
  id: string
  title: string
  body: string
  created_by: string
  created_by_username?: string
  created_at: string
}

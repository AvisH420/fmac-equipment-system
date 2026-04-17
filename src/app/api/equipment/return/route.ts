import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { equipment_id } = await request.json()
  if (!equipment_id) return NextResponse.json({ error: 'Missing equipment_id' }, { status: 400 })

  // Get item + user profile
  const [{ data: item }, { data: profile }] = await Promise.all([
    supabase.from('equipment').select('*').eq('id', equipment_id).single(),
    supabase.from('profiles').select('role, username').eq('id', user.id).single(),
  ])

  if (!item || item.status !== 'checked_out') {
    return NextResponse.json({ error: 'Equipment is not checked out' }, { status: 409 })
  }

  // Only the borrower or admin can return
  if (item.checked_out_by !== user.id && profile?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const now = new Date().toISOString()

  await supabase.from('equipment').update({
    status: 'available',
    checked_out_by: null,
    purpose: null,
    return_at: now,
    updated_at: now,
  }).eq('id', equipment_id)

  await supabase.from('activity_logs').insert({
    equipment_id,
    equipment_name: item.name,
    user_id: user.id,
    username: profile?.username || '',
    action: 'return',
    purpose: item.purpose,
  })

  return NextResponse.json({ success: true })
}

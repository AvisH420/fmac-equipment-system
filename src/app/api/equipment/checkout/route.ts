import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { equipment_id, purpose } = await request.json()
  if (!equipment_id || !purpose?.trim()) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
  }

  // Check availability
  const { data: item } = await supabase
    .from('equipment')
    .select('status')
    .eq('id', equipment_id)
    .single()

  if (!item || item.status !== 'available') {
    return NextResponse.json({ error: 'Equipment not available' }, { status: 409 })
  }

  const now = new Date().toISOString()

  // Update equipment
  const { error: updateError } = await supabase
    .from('equipment')
    .update({
      status: 'checked_out',
      checked_out_by: user.id,
      purpose: purpose.trim(),
      checkout_at: now,
      return_at: null,
      updated_at: now,
    })
    .eq('id', equipment_id)

  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 })

  // Get equipment name for log
  const { data: equipData } = await supabase
    .from('equipment')
    .select('name')
    .eq('id', equipment_id)
    .single()

  const { data: profileData } = await supabase
    .from('profiles')
    .select('username')
    .eq('id', user.id)
    .single()

  // Log activity
  await supabase.from('activity_logs').insert({
    equipment_id,
    equipment_name: equipData?.name || '',
    user_id: user.id,
    username: profileData?.username || '',
    action: 'checkout',
    purpose: purpose.trim(),
  })

  return NextResponse.json({ success: true })
}

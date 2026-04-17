import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Nav } from '@/components/Nav'
import { AdminClient } from './AdminClient'

export default async function AdminPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!profile || profile.role !== 'admin') redirect('/dashboard')

  const [{ data: equipment }, { data: users }, { data: logs }, { data: announcements }] = await Promise.all([
    supabase.from('equipment').select('*').order('name'),
    supabase.from('profiles').select('*').order('username'),
    supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(100),
    supabase.from('announcements_with_usernames').select('*').order('created_at', { ascending: false }),
  ])

  return (
    <div className="min-h-screen flex flex-col">
      <Nav role="admin" username={profile.username} />
      <AdminClient
        initialEquipment={equipment || []}
        initialUsers={users || []}
        initialLogs={logs || []}
        initialAnnouncements={announcements || []}
        profile={profile}
      />
    </div>
  )
}

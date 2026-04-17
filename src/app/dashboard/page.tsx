import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Nav } from '@/components/Nav'
import { DashboardClient } from './DashboardClient'

export default async function DashboardPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!profile) redirect('/auth/login')

  const { data: equipment } = await supabase
    .from('equipment_with_usernames')
    .select('*')
    .order('name')

  const { data: announcements } = await supabase
    .from('announcements_with_usernames')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(5)

  return (
    <div className="min-h-screen flex flex-col">
      <Nav role={profile.role} username={profile.username} />
      <DashboardClient
        initialEquipment={equipment || []}
        announcements={announcements || []}
        profile={profile}
      />
    </div>
  )
}

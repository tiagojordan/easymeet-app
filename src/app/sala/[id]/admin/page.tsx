import { redirect } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import AdminDashboard from './AdminDashboard'
import type { RoomWithParticipants, TimeSlot } from '@/types'

export default async function AdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ key?: string }>
}) {
  const { id }  = await params
  const { key } = await searchParams

  // No key in URL → deny immediately
  if (!key) {
    redirect('/?error=acceso-denegado')
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  const { data, error } = await supabase
    .from('rooms')
    .select(`
      id, name, organizer_name, admin_key,
      date_range_start, date_range_end,
      status, selected_slot, created_at, expires_at,
      participants ( id, name, status, created_at )
    `)
    .eq('id', id)
    .single()

  // Room not found
  if (error || !data) {
    redirect('/')
  }

  // Wrong admin key
  if ((data.admin_key as string) !== key) {
    redirect('/?error=acceso-denegado')
  }

  type RawParticipant = { id: string; name: string; status: string; created_at: string }

  const participants = (data.participants as RawParticipant[])
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .map(({ id: pid, name, status }) => ({
      id:     pid,
      name,
      status: status as 'pending' | 'confirmed',
    }))

  const room: RoomWithParticipants = {
    id:               data.id as string,
    name:             data.name as string,
    organizer_name:   data.organizer_name as string,
    admin_key:        data.admin_key as string,
    date_range_start: data.date_range_start as string,
    date_range_end:   data.date_range_end as string,
    status:           data.status as 'open' | 'completed' | 'expired',
    selected_slot:    data.selected_slot as TimeSlot | null,
    created_at:       data.created_at as string,
    expires_at:       data.expires_at as string,
    participants,
  }

  return <AdminDashboard room={room} adminKey={key} />
}

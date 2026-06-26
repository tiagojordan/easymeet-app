// F4 + F5 + F6 + F7 — Participant flow
import Link from 'next/link'
import Logo from '@/components/Logo'
import { createSupabaseServerClient } from '@/lib/supabase'
import { formatDateDisplay, formatTimeDisplay } from '@/lib/utils'
import ParticipantFlow from './ParticipantFlow'
import EntryForm from './EntryForm'
import type { TimeSlot } from '@/types'

// ─── Shared shell layout ──────────────────────────────────────────────────────

function SalaShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-cream flex flex-col">
      <header className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center">
          <Link href="/"><Logo /></Link>
        </div>
      </header>
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="bg-white rounded-2xl border border-gray-200 p-8 w-full max-w-md shadow-sm">
          {children}
        </div>
      </main>
    </div>
  )
}

// ─── Special states ───────────────────────────────────────────────────────────

function RoomNotFound() {
  return (
    <SalaShell>
      <div className="text-center py-2">
        <p className="text-5xl mb-4">🔍</p>
        <h1 className="font-display font-black text-navy text-xl mb-2">
          Este link no es válido.
        </h1>
        <p className="font-body text-gray-500 text-sm mb-7 leading-relaxed">
          La sala no existe o el link está incompleto.
        </p>
        <Link
          href="/crear"
          className="inline-block bg-coral hover:bg-coral-hover text-white font-display font-bold rounded-xl px-6 py-3 text-sm transition-colors duration-150"
        >
          Crear tu propia sala →
        </Link>
      </div>
    </SalaShell>
  )
}

function RoomExpired() {
  return (
    <SalaShell>
      <div className="text-center py-2">
        <p className="text-5xl mb-4">⏰</p>
        <h1 className="font-display font-black text-navy text-xl mb-2">
          Este link venció.
        </h1>
        <p className="font-body text-gray-500 text-sm mb-7 leading-relaxed">
          Los links de EasyMeet duran 7 días. Este ya expiró.
        </p>
        <Link
          href="/crear"
          className="inline-block bg-coral hover:bg-coral-hover text-white font-display font-bold rounded-xl px-6 py-3 text-sm transition-colors duration-150"
        >
          Crear tu propia sala →
        </Link>
      </div>
    </SalaShell>
  )
}

function RoomClosed({ slot }: { slot: TimeSlot | null }) {
  return (
    <SalaShell>
      <div className="text-center py-2">
        <p className="text-5xl mb-4">✅</p>
        <h1 className="font-display font-black text-navy text-xl mb-2">
          Esta sala ya terminó.
        </h1>
        {slot ? (
          <p className="font-body text-gray-600 text-sm leading-relaxed">
            Quedaron para el{' '}
            <span className="font-semibold text-navy capitalize">{formatDateDisplay(slot.date)}</span>
            {' '}de{' '}
            <span className="font-semibold text-navy">{formatTimeDisplay(slot.start_time)}</span>
            {' '}a{' '}
            <span className="font-semibold text-navy">{formatTimeDisplay(slot.end_time)}</span>.
          </p>
        ) : (
          <p className="font-body text-gray-500 text-sm leading-relaxed">
            El organizador ya eligió el horario.
          </p>
        )}
      </div>
    </SalaShell>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type Params = Promise<{ id: string }>
type SearchParams = Promise<{
  participant?: string
  calendar_slots?: string
  calendar_error?: string
  admin_key?: string
}>

export default async function SalaPage({
  params,
  searchParams,
}: {
  params: Params
  searchParams: SearchParams
}) {
  const { id } = await params
  const { participant, calendar_slots, calendar_error, admin_key } = await searchParams

  const supabase = await createSupabaseServerClient()

  // Fetch room with participant list
  const { data: room, error: roomError } = await supabase
    .from('rooms')
    .select(`
      id, name, organizer_name,
      date_range_start, date_range_end,
      status, selected_slot, expires_at,
      participants ( id, status )
    `)
    .eq('id', id)
    .single()

  if (roomError || !room) return <RoomNotFound />

  // Expired: DB flag OR column value
  const isExpired =
    room.status === 'expired' ||
    new Date(room.expires_at as string) < new Date()

  if (isExpired) return <RoomExpired />

  if (room.status === 'completed') {
    return <RoomClosed slot={(room.selected_slot as TimeSlot | null) ?? null} />
  }

  // Count confirmed participants for the entry form badge
  const participantRows = (room.participants ?? []) as { id: string; status: string }[]
  const confirmedCount = participantRows.filter(p => p.status === 'confirmed').length

  // Parse calendar_slots if present (returned from Google Calendar OAuth callback)
  let initialCalendarSlots: TimeSlot[] | undefined
  if (typeof calendar_slots === 'string') {
    try {
      initialCalendarSlots = JSON.parse(decodeURIComponent(calendar_slots)) as TimeSlot[]
    } catch {
      // malformed — ignore and fall through to F5
    }
  }

  const calendarErrorParam =
    typeof calendar_error === 'string' ? calendar_error : undefined

  // If a participant_id is in the URL, validate and route accordingly
  if (participant) {
    const { data: existing } = await supabase
      .from('participants')
      .select('id, name, status')
      .eq('id', participant)
      .eq('room_id', id)
      .single()

    if (existing) {
      return (
        <ParticipantFlow
          participantId={existing.id as string}
          participantName={existing.name as string}
          roomId={id}
          roomName={room.name as string}
          dateRangeStart={room.date_range_start as string}
          dateRangeEnd={room.date_range_end as string}
          initialStatus={existing.status as 'pending' | 'confirmed'}
          initialCalendarSlots={
            existing.status === 'pending' ? initialCalendarSlots : undefined
          }
          calendarError={
            existing.status === 'pending' ? calendarErrorParam : undefined
          }
          adminReturnKey={typeof admin_key === 'string' ? admin_key : undefined}
        />
      )
    }
    // Invalid / foreign participant_id → fall through to F4
  }

  // F4: name entry
  return (
    <EntryForm
      roomId={id}
      roomName={room.name as string}
      organizerName={room.organizer_name as string}
      confirmedCount={confirmedCount}
    />
  )
}

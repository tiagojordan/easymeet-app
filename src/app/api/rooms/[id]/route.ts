import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import type { ApiResponse, RoomWithParticipants, TimeSlot } from '@/types'

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}

// ─── GET /api/rooms/[id] ──────────────────────────────────────────────────────

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse<ApiResponse<RoomWithParticipants>>> {
  const { id } = await params

  const { data, error } = await getSupabase()
    .from('rooms')
    .select(`
      id, name, organizer_name, admin_key,
      date_range_start, date_range_end,
      status, selected_slot, created_at, expires_at,
      participants ( id, name, status, created_at )
    `)
    .eq('id', id)
    .single()

  if (error || !data) {
    return NextResponse.json({ data: null, error: 'Sala no encontrada.' }, { status: 404 })
  }

  type RawParticipant = { id: string; name: string; status: string; created_at: string }

  const participants = (data.participants as RawParticipant[])
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .map(({ id, name, status }) => ({
      id,
      name,
      status: status as 'pending' | 'confirmed',
    }))

  const room: RoomWithParticipants = {
    id: data.id as string,
    name: data.name as string,
    organizer_name: data.organizer_name as string,
    admin_key: data.admin_key as string,
    date_range_start: data.date_range_start as string,
    date_range_end: data.date_range_end as string,
    status: data.status as 'open' | 'completed' | 'expired',
    selected_slot: data.selected_slot as TimeSlot | null,
    created_at: data.created_at as string,
    expires_at: data.expires_at as string,
    participants,
  }

  return NextResponse.json({ data: room, error: null })
}

// ─── PATCH /api/rooms/[id] ────────────────────────────────────────────────────

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse<ApiResponse<{ id: string }>>> {
  const { id } = await params

  let body: unknown
  try { body = await req.json() }
  catch {
    return NextResponse.json({ data: null, error: 'Cuerpo de la solicitud inválido.' }, { status: 400 })
  }

  const { admin_key, selected_slot } = (body ?? {}) as Record<string, unknown>

  if (typeof admin_key !== 'string' || !admin_key) {
    return NextResponse.json({ data: null, error: 'admin_key requerido.' }, { status: 400 })
  }
  if (!selected_slot || typeof selected_slot !== 'object') {
    return NextResponse.json({ data: null, error: 'selected_slot requerido.' }, { status: 400 })
  }

  const db = getSupabase()

  // Validate admin_key
  const { data: room, error: roomError } = await db
    .from('rooms')
    .select('admin_key')
    .eq('id', id)
    .single()

  if (roomError || !room) {
    return NextResponse.json({ data: null, error: 'Sala no encontrada.' }, { status: 404 })
  }
  if ((room.admin_key as string) !== admin_key) {
    return NextResponse.json({ data: null, error: 'Acceso denegado.' }, { status: 403 })
  }

  // Mark room as completed with the chosen slot
  const { error: updateError } = await db
    .from('rooms')
    .update({ status: 'completed', selected_slot })
    .eq('id', id)

  if (updateError) {
    console.error('[PATCH /api/rooms/:id] update:', updateError)
    return NextResponse.json({ data: null, error: 'Error al confirmar el horario.' }, { status: 500 })
  }

  // Delete all availability data for this room (cleanup per business rule)
  const { error: deleteError } = await db
    .from('availabilities')
    .delete()
    .eq('room_id', id)

  if (deleteError) {
    console.error('[PATCH /api/rooms/:id] delete availabilities:', deleteError)
    // Non-fatal: room is already marked completed, cleanup can be retried
  }

  return NextResponse.json({ data: { id }, error: null })
}

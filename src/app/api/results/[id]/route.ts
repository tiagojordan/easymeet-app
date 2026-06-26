// POST /api/results/[id] — validate admin key, compute top 3 common slots
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { calculateTopSlots } from '@/lib/slot-calculator'
import type { ApiResponse, Availability, ComputedSlot, Participant } from '@/types'

function supabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}

function err(status: number, message: string) {
  return NextResponse.json<ApiResponse<{ slots: ComputedSlot[] }>>(
    { data: null, error: message },
    { status },
  )
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse<ApiResponse<{ slots: ComputedSlot[] }>>> {
  const { id } = await params

  let body: unknown
  try { body = await req.json() }
  catch { return err(400, 'Cuerpo de la solicitud inválido.') }

  const { admin_key } = (body ?? {}) as Record<string, unknown>
  if (typeof admin_key !== 'string' || !admin_key) {
    return err(400, 'admin_key requerido.')
  }

  const db = supabase()

  // Validate room and admin_key
  const { data: room, error: roomError } = await db
    .from('rooms')
    .select('admin_key, status')
    .eq('id', id)
    .single()

  if (roomError || !room) return err(404, 'Sala no encontrada.')
  if ((room.admin_key as string) !== admin_key) return err(403, 'Acceso denegado.')

  // Fetch confirmed participants and their availabilities in parallel
  const [{ data: participants }, { data: availabilities }] = await Promise.all([
    db
      .from('participants')
      .select('id, room_id, name, status, created_at')
      .eq('room_id', id),
    db
      .from('availabilities')
      .select('id, participant_id, room_id, input_type, raw_input, extracted_slots, confirmed_by_user, created_at')
      .eq('room_id', id)
      .eq('confirmed_by_user', true),
  ])

  const slots = calculateTopSlots(
    (availabilities ?? []) as Availability[],
    (participants ?? []) as Participant[],
  )

  return NextResponse.json({ data: { slots }, error: null })
}

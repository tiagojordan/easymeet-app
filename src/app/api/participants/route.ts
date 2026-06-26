// POST /api/participants — add a participant to a room
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import type { ApiResponse } from '@/types'

function supabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}

export async function POST(req: NextRequest): Promise<NextResponse<ApiResponse<{ id: string }>>> {
  let body: unknown
  try { body = await req.json() }
  catch { return NextResponse.json({ data: null, error: 'Cuerpo de la solicitud inválido.' }, { status: 400 }) }

  const { room_id, name } = (body ?? {}) as Record<string, unknown>

  if (typeof room_id !== 'string' || !room_id.trim()) {
    return NextResponse.json({ data: null, error: 'room_id es requerido.' }, { status: 400 })
  }

  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 40) {
    return NextResponse.json(
      { data: null, error: 'El nombre debe tener entre 2 y 40 caracteres.' },
      { status: 400 },
    )
  }

  const db = supabase()

  // Verify room exists, is open, and hasn't expired
  const { data: room, error: roomError } = await db
    .from('rooms')
    .select('id, status, expires_at')
    .eq('id', room_id.trim())
    .single()

  if (roomError || !room) {
    return NextResponse.json({ data: null, error: 'La sala no existe.' }, { status: 404 })
  }

  if (room.status !== 'open') {
    return NextResponse.json({ data: null, error: 'Esta sala ya no está abierta.' }, { status: 400 })
  }

  if (new Date(room.expires_at as string) < new Date()) {
    return NextResponse.json({ data: null, error: 'Este link ya venció.' }, { status: 400 })
  }

  // Insert participant
  const { data: participant, error: insertError } = await db
    .from('participants')
    .insert({ room_id: room_id.trim(), name: name.trim(), status: 'pending' })
    .select('id')
    .single()

  if (insertError || !participant) {
    console.error('[POST /api/participants]', insertError)
    return NextResponse.json({ data: null, error: 'No pudimos unirte a la sala. Inténtalo de nuevo.' }, { status: 500 })
  }

  return NextResponse.json({ data: { id: participant.id as string }, error: null })
}

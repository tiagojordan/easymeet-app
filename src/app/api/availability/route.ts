// POST /api/availability — save confirmed availability, mark participant as confirmed
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import type { ApiResponse, TimeSlot } from '@/types'

function supabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}

function err(status: number, message: string) {
  return NextResponse.json<ApiResponse<{ id: string }>>(
    { data: null, error: message },
    { status },
  )
}

export async function POST(
  req: NextRequest,
): Promise<NextResponse<ApiResponse<{ id: string }>>> {
  let body: unknown
  try { body = await req.json() }
  catch { return err(400, 'Cuerpo de la solicitud inválido.') }

  const { participant_id, room_id, input_type, raw_input, extracted_slots } =
    (body ?? {}) as Record<string, unknown>

  if (
    typeof participant_id !== 'string' || !participant_id.trim() ||
    typeof room_id !== 'string' || !room_id.trim() ||
    typeof input_type !== 'string' ||
    !Array.isArray(extracted_slots)
  ) {
    return err(400, 'Faltan campos requeridos.')
  }

  if (!['text', 'photo', 'voice', 'calendar'].includes(input_type)) {
    return err(400, 'Tipo de input inválido.')
  }

  const db = supabase()

  // 1. Delete any existing availability for this participant (upsert-like replace)
  await db.from('availabilities').delete().eq('participant_id', participant_id)

  // 2. Insert new availability with confirmed_by_user = true
  const { data: inserted, error: insertError } = await db
    .from('availabilities')
    .insert({
      participant_id,
      room_id,
      input_type,
      raw_input: typeof raw_input === 'string' ? raw_input : null,
      extracted_slots: extracted_slots as TimeSlot[],
      confirmed_by_user: true,
    })
    .select('id')
    .single()

  if (insertError || !inserted) {
    console.error('[POST /api/availability] insert:', insertError)
    return err(500, 'Error al guardar tu disponibilidad. Inténtalo de nuevo.')
  }

  // 3. Update participant status to 'confirmed'
  const { error: updateError } = await db
    .from('participants')
    .update({ status: 'confirmed' })
    .eq('id', participant_id)

  if (updateError) {
    console.error('[POST /api/availability] update participant:', updateError)
    return err(500, 'Error al confirmar tu participación. Inténtalo de nuevo.')
  }

  return NextResponse.json({ data: { id: inserted.id as string }, error: null })
}

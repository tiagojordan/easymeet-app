import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import type { ApiResponse } from '@/types'

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}

export async function POST(
  req: NextRequest,
): Promise<NextResponse<ApiResponse<{ id: string; admin_key: string }>>> {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json(
      { data: null, error: 'Cuerpo de la petición inválido.' },
      { status: 400 },
    )
  }

  const {
    name,
    organizer_name,
    date_range_start,
    date_range_end,
  } = body as Record<string, string>

  // ─── Validation ──────────────────────────────────────────────────────────
  if (!name || name.trim().length < 1 || name.trim().length > 60) {
    return NextResponse.json(
      { data: null, error: 'El nombre de la sala debe tener entre 1 y 60 caracteres.' },
      { status: 400 },
    )
  }
  if (
    !organizer_name ||
    organizer_name.trim().length < 2 ||
    organizer_name.trim().length > 40
  ) {
    return NextResponse.json(
      { data: null, error: 'Tu nombre debe tener entre 2 y 40 caracteres.' },
      { status: 400 },
    )
  }
  if (!date_range_start || !date_range_end) {
    return NextResponse.json(
      { data: null, error: 'Las fechas de búsqueda son requeridas.' },
      { status: 400 },
    )
  }
  if (date_range_start > date_range_end) {
    return NextResponse.json(
      { data: null, error: 'La fecha de inicio debe ser anterior a la de fin.' },
      { status: 400 },
    )
  }

  // ─── Insert ───────────────────────────────────────────────────────────────
  const admin_key = crypto.randomUUID()

  const { data, error } = await getSupabase()
    .from('rooms')
    .insert({
      name: name.trim(),
      organizer_name: organizer_name.trim(),
      admin_key,
      date_range_start,
      date_range_end,
    })
    .select('id')
    .single()

  if (error || !data) {
    console.error('[POST /api/rooms]', error)
    return NextResponse.json(
      { data: null, error: 'No pudimos crear la sala. Inténtalo de nuevo.' },
      { status: 500 },
    )
  }

  return NextResponse.json({ data: { id: data.id as string, admin_key }, error: null })
}

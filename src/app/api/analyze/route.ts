// POST /api/analyze — send input to Gemini, return extracted TimeSlot[]
import { NextRequest, NextResponse } from 'next/server'
import {
  analyzeTextAvailability,
  analyzePhotoAvailability,
  transcribeAudio,
} from '@/lib/gemini'
import { getTodayLima } from '@/lib/utils'
import type { ApiResponse, TimeSlot } from '@/types'

type ResponseData = { extracted_slots: TimeSlot[]; raw_transcript: string | null }

const WEEKDAYS_ES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

function getTodayWeekday(): string {
  return WEEKDAYS_ES[new Date().getDay()]
}

function err(status: number, message: string) {
  return NextResponse.json<ApiResponse<ResponseData>>(
    { data: null, error: message },
    { status },
  )
}

export async function POST(
  req: NextRequest,
): Promise<NextResponse<ApiResponse<ResponseData>>> {
  let body: unknown
  try { body = await req.json() }
  catch { return err(400, 'Cuerpo de la solicitud inválido.') }

  const { input_type, content, date_range_start, date_range_end, participant_name } =
    (body ?? {}) as Record<string, unknown>

  if (
    typeof input_type !== 'string' ||
    typeof content !== 'string' ||
    typeof date_range_start !== 'string' ||
    typeof date_range_end !== 'string'
  ) {
    return err(400, 'Faltan campos requeridos.')
  }

  const today = getTodayLima()
  const name = typeof participant_name === 'string' ? participant_name : 'el participante'

  try {
    // ── Text ─────────────────────────────────────────────────────────────────
    if (input_type === 'text') {
      if (content.trim().length < 10) {
        return err(400, 'El texto es demasiado corto (mínimo 10 caracteres).')
      }
      const slots = await analyzeTextAvailability(
        content, name, date_range_start, date_range_end, today, getTodayWeekday(),
      )
      return NextResponse.json({ data: { extracted_slots: slots, raw_transcript: null }, error: null })
    }

    // ── Photo ─────────────────────────────────────────────────────────────────
    if (input_type === 'photo') {
      const match = content.match(/^data:([^;]+);base64,(.+)$/)
      if (!match) return err(400, 'Formato de imagen inválido.')
      const [, mimeType, base64] = match

      const result = await analyzePhotoAvailability(
        base64, mimeType, date_range_start, date_range_end, today,
      )

      // Gemini returns { error: "no_se_pudo_leer" } when image is unreadable
      if (!Array.isArray(result)) {
        return err(422, 'No pudimos leer la imagen. Intenta con una foto más clara o usa texto.')
      }

      return NextResponse.json({ data: { extracted_slots: result, raw_transcript: null }, error: null })
    }

    // ── Voice ─────────────────────────────────────────────────────────────────
    if (input_type === 'voice') {
      const match = content.match(/^data:([^;]+);base64,(.+)$/)
      if (!match) return err(400, 'Formato de audio inválido.')
      const [, mimeType, base64] = match

      // Step 1: transcribe
      const transcript = await transcribeAudio(base64, mimeType)
      if (!transcript?.trim()) {
        return err(422, 'No pudimos entender el audio. Intenta de nuevo o usa texto.')
      }

      // Step 2: analyze transcript as text
      const slots = await analyzeTextAvailability(
        transcript, name, date_range_start, date_range_end, today, getTodayWeekday(),
      )
      return NextResponse.json({ data: { extracted_slots: slots, raw_transcript: transcript }, error: null })
    }

    return err(400, 'Tipo de input no soportado.')
  } catch (error) {
    console.error('[POST /api/analyze]', error)
    return err(500, 'No pudimos analizar tu disponibilidad. Intenta de nuevo.')
  }
}

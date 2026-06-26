// GET /api/calendar/callback — handle OAuth callback, fetch free slots, redirect
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import type { TimeSlot } from '@/types'

// ─── Date helpers ─────────────────────────────────────────────────────────────

function enumerateDates(start: string, end: string): string[] {
  const dates: string[] = []
  const curr = new Date(start + 'T12:00:00Z')
  const last = new Date(end + 'T12:00:00Z')
  while (curr <= last) {
    const y = curr.getUTCFullYear()
    const m = String(curr.getUTCMonth() + 1).padStart(2, '0')
    const d = String(curr.getUTCDate()).padStart(2, '0')
    dates.push(`${y}-${m}-${d}`)
    curr.setUTCDate(curr.getUTCDate() + 1)
  }
  return dates
}

function minutesToHHMM(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
}

// ─── Busy → free inversion ────────────────────────────────────────────────────

function invertBusyToFree(
  busyBlocks: { start: string; end: string }[],
  dateStart: string,
  dateEnd: string,
): TimeSlot[] {
  const DAY_START = 8 * 60   // 08:00 in minutes since midnight Lima
  const DAY_END   = 22 * 60  // 22:00 in minutes since midnight Lima
  const result: TimeSlot[] = []

  for (const date of enumerateDates(dateStart, dateEnd)) {
    // Lima midnight = T05:00Z because Lima is always UTC-5 (no DST)
    const dayMidnightMs = new Date(`${date}T05:00:00Z`).getTime()

    // Map each busy block to [startMin, endMin] in minutes since Lima midnight,
    // clamped to the usable day window 08:00–22:00
    const busy = busyBlocks
      .map(b => ({
        start: Math.max(Math.round((new Date(b.start).getTime() - dayMidnightMs) / 60000), DAY_START),
        end:   Math.min(Math.round((new Date(b.end).getTime()   - dayMidnightMs) / 60000), DAY_END),
      }))
      .filter(b => b.start < b.end && b.start < DAY_END && b.end > DAY_START)
      .sort((a, b) => a.start - b.start)

    if (busy.length === 0) {
      result.push({ date, start_time: '08:00', end_time: '22:00', available: true })
      continue
    }

    let cursor = DAY_START

    for (const block of busy) {
      if (cursor < block.start) {
        result.push({ date, start_time: minutesToHHMM(cursor), end_time: minutesToHHMM(block.start), available: true })
      }
      result.push({ date, start_time: minutesToHHMM(block.start), end_time: minutesToHHMM(block.end), available: false })
      cursor = block.end
    }

    if (cursor < DAY_END) {
      result.push({ date, start_time: minutesToHHMM(cursor), end_time: '22:00', available: true })
    }
  }

  return result
}

// ─── Route ────────────────────────────────────────────────────────────────────

export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams } = request.nextUrl
  const code       = searchParams.get('code')
  const stateParam = searchParams.get('state')
  const oauthError = searchParams.get('error')

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'

  // Helper: redirect to participant flow with error
  function errorRedirectFor(roomId: string, participantId: string) {
    return NextResponse.redirect(
      `${baseUrl}/sala/${roomId}?participant=${participantId}&calendar_error=denied`,
    )
  }

  // Decode state first so we can redirect back to the right room on any error
  let roomId = ''
  let participantId = ''
  if (stateParam) {
    try {
      const decoded = JSON.parse(Buffer.from(stateParam, 'base64').toString('utf-8')) as {
        room_id: string
        participant_id: string
      }
      roomId = decoded.room_id
      participantId = decoded.participant_id
    } catch {
      // malformed state — can't recover
      return NextResponse.redirect(`${baseUrl}/`)
    }
  } else {
    return NextResponse.redirect(`${baseUrl}/`)
  }

  // User denied access or Google returned an error
  if (oauthError || !code) {
    return errorRedirectFor(roomId, participantId)
  }

  try {
    // 1. Exchange code for access_token
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id:     process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri:  `${baseUrl}/api/calendar/callback`,
        grant_type:    'authorization_code',
      }),
    })

    if (!tokenRes.ok) {
      console.error('[calendar/callback] Token exchange failed:', await tokenRes.text())
      return errorRedirectFor(roomId, participantId)
    }

    const { access_token } = (await tokenRes.json()) as { access_token: string }

    // 2. Fetch room date range from Supabase
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    )

    const { data: room, error: roomError } = await supabase
      .from('rooms')
      .select('date_range_start, date_range_end')
      .eq('id', roomId)
      .single()

    if (roomError || !room) {
      console.error('[calendar/callback] Room not found:', roomError)
      return errorRedirectFor(roomId, participantId)
    }

    const dateStart = room.date_range_start as string
    const dateEnd   = room.date_range_end as string

    // 3. Call Google Calendar FreeBusy API
    const freeBusyRes = await fetch('https://www.googleapis.com/calendar/v3/freeBusy', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        timeMin: `${dateStart}T00:00:00-05:00`,
        timeMax: `${dateEnd}T23:59:59-05:00`,
        timeZone: 'America/Lima',
        items: [{ id: 'primary' }],
      }),
    })

    if (!freeBusyRes.ok) {
      console.error('[calendar/callback] FreeBusy failed:', await freeBusyRes.text())
      return errorRedirectFor(roomId, participantId)
    }

    const freeBusyData = (await freeBusyRes.json()) as {
      calendars: { primary: { busy: { start: string; end: string }[] } }
    }

    const busyBlocks = freeBusyData.calendars?.primary?.busy ?? []
    const slots = invertBusyToFree(busyBlocks, dateStart, dateEnd)

    // 4. Redirect to participant flow with encoded slots
    const calendarSlots = encodeURIComponent(JSON.stringify(slots))
    return NextResponse.redirect(
      `${baseUrl}/sala/${roomId}?participant=${participantId}&calendar_slots=${calendarSlots}`,
    )
  } catch (err) {
    console.error('[calendar/callback] Unexpected error:', err)
    return errorRedirectFor(roomId, participantId)
  }
}

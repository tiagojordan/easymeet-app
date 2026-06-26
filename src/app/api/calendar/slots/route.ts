// POST /api/calendar/slots — return free slots from Google Calendar
// TODO (F5): implement per SCHEMA.md §3
import { NextResponse } from 'next/server'
import type { ApiResponse, TimeSlot } from '@/types'

export async function POST(): Promise<NextResponse<ApiResponse<{ extracted_slots: TimeSlot[] }>>> {
  return NextResponse.json({ data: null, error: 'Not implemented' }, { status: 501 })
}

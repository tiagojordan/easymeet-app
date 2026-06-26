import { google } from 'googleapis'
import type { TimeSlot } from '@/types'

const SCOPES = ['https://www.googleapis.com/auth/calendar.readonly']

export function buildOAuthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    `${process.env.NEXT_PUBLIC_BASE_URL}/api/calendar/callback`,
  )
}

export function buildAuthUrl(state: string): string {
  const oauth2Client = buildOAuthClient()
  return oauth2Client.generateAuthUrl({
    access_type: 'online',
    scope: SCOPES,
    prompt: 'consent',
    state,
  })
}

export async function exchangeCodeForToken(code: string): Promise<string> {
  const oauth2Client = buildOAuthClient()
  const { tokens } = await oauth2Client.getToken(code)
  return tokens.access_token!
}

export async function getFreeSlotsFromCalendar(
  accessToken: string,
  dateStart: string,
  dateEnd: string,
): Promise<TimeSlot[]> {
  const response = await fetch('https://www.googleapis.com/calendar/v3/freeBusy', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      timeMin: `${dateStart}T00:00:00-05:00`,
      timeMax: `${dateEnd}T23:59:59-05:00`,
      timeZone: 'America/Lima',
      items: [{ id: 'primary' }],
    }),
  })

  const data = await response.json() as {
    calendars: { primary: { busy: { start: string; end: string }[] } }
  }
  const busyBlocks = data.calendars.primary.busy

  return invertBusyToFree(busyBlocks, dateStart, dateEnd)
}

function invertBusyToFree(
  busyBlocks: { start: string; end: string }[],
  dateStart: string,
  dateEnd: string,
): TimeSlot[] {
  const slots: TimeSlot[] = []
  const start = new Date(dateStart + 'T08:00:00-05:00')
  const end = new Date(dateEnd + 'T22:00:00-05:00')

  let current = start
  for (const busy of busyBlocks) {
    const busyStart = new Date(busy.start)
    const busyEnd = new Date(busy.end)

    if (current < busyStart) {
      slots.push(buildSlot(current, busyStart, true))
    }
    slots.push(buildSlot(busyStart, busyEnd, false))
    current = busyEnd
  }

  if (current < end) {
    slots.push(buildSlot(current, end, true))
  }

  return slots
}

function buildSlot(start: Date, end: Date, available: boolean): TimeSlot {
  const toDate = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'America/Lima' })
  const toTime = (d: Date) =>
    d.toLocaleTimeString('en-GB', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit' })

  return { date: toDate(start), start_time: toTime(start), end_time: toTime(end), available }
}

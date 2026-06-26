import type { Availability, Participant, ComputedSlot } from '@/types'

function parseTime(date: string, time: string): Date {
  return new Date(`${date}T${time}:00-05:00`)
}

function addMinutes(d: Date, minutes: number): Date {
  return new Date(d.getTime() + minutes * 60 * 1000)
}

function formatBlockKey(d: Date): string {
  return d.toISOString()
}

function parseBlockKey(key: string): Date {
  return new Date(key)
}

function formatDate(d: Date): string {
  return d.toLocaleDateString('en-CA', { timeZone: 'America/Lima' })
}

function formatTime(d: Date): string {
  return d.toLocaleTimeString('en-GB', {
    timeZone: 'America/Lima',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function calculateTopSlots(
  availabilities: Availability[],
  participants: Participant[],
): ComputedSlot[] {
  const confirmedParticipants = participants.filter(p => p.status === 'confirmed')
  const total = confirmedParticipants.length

  if (total === 0) return []

  const blocks: Map<string, number> = new Map()

  for (const avail of availabilities) {
    for (const slot of avail.extracted_slots) {
      if (!slot.available) continue

      const start = parseTime(slot.date, slot.start_time)
      const end = parseTime(slot.date, slot.end_time)
      let current = start

      while (current < end) {
        const key = formatBlockKey(current)
        blocks.set(key, (blocks.get(key) ?? 0) + 1)
        current = addMinutes(current, 30)
      }
    }
  }

  const universalBlocks: Date[] = []
  for (const [key, count] of blocks.entries()) {
    if (count === total) {
      universalBlocks.push(parseBlockKey(key))
    }
  }

  universalBlocks.sort((a, b) => a.getTime() - b.getTime())

  const windows: { start: Date; end: Date }[] = []
  for (const block of universalBlocks) {
    const last = windows[windows.length - 1]
    if (last && block.getTime() === last.end.getTime()) {
      last.end = addMinutes(block, 30)
    } else {
      windows.push({ start: block, end: addMinutes(block, 30) })
    }
  }

  const validWindows = windows.filter(
    w => w.end.getTime() - w.start.getTime() >= 60 * 60 * 1000,
  )

  validWindows.sort((a, b) => {
    const durationDiff =
      b.end.getTime() - b.start.getTime() - (a.end.getTime() - a.start.getTime())
    if (durationDiff !== 0) return durationDiff
    const aEvening = a.start.getHours() >= 17 ? 1 : 0
    const bEvening = b.start.getHours() >= 17 ? 1 : 0
    return bEvening - aEvening
  })

  return validWindows.slice(0, 3).map(w => ({
    date: formatDate(w.start),
    start_time: formatTime(w.start),
    end_time: formatTime(w.end),
    duration_minutes: (w.end.getTime() - w.start.getTime()) / 60000,
    participants_available: total,
    total_participants: total,
  }))
}

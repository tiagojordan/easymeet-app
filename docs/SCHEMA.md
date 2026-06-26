# EasyMeet — Technical Schema
Version 1.0 | June 2026

---

## 1. TypeScript Types (`src/types/index.ts`)

```typescript
export type TimeSlot = {
  date: string        // "YYYY-MM-DD"
  start_time: string  // "HH:MM" 24-hour
  end_time: string    // "HH:MM" 24-hour
  available: boolean
}

export type Room = {
  id: string
  name: string
  organizer_name: string
  admin_key: string
  date_range_start: string  // "YYYY-MM-DD"
  date_range_end: string    // "YYYY-MM-DD"
  status: 'open' | 'completed' | 'expired'
  selected_slot: TimeSlot | null
  created_at: string
  expires_at: string
}

export type Participant = {
  id: string
  room_id: string
  name: string
  status: 'pending' | 'confirmed'
  created_at: string
}

export type Availability = {
  id: string
  participant_id: string
  room_id: string
  input_type: 'text' | 'photo' | 'voice' | 'calendar'
  raw_input: string | null
  extracted_slots: TimeSlot[]
  confirmed_by_user: boolean
  created_at: string
}

export type ApiResponse<T> = {
  data: T | null
  error: string | null
}

export type RoomWithParticipants = Room & {
  participants: Pick<Participant, 'id' | 'name' | 'status'>[]
}

export type ComputedSlot = {
  date: string
  start_time: string
  end_time: string
  duration_minutes: number
  participants_available: number
  total_participants: number
}
```

---

## 2. Database Schema (Supabase / PostgreSQL)

Run this SQL in the Supabase SQL Editor. Run it once on project setup.

```sql
-- ─── ROOMS ───────────────────────────────────────────────────────────────────
CREATE TABLE rooms (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name              TEXT        NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  organizer_name    TEXT        NOT NULL CHECK (char_length(organizer_name) BETWEEN 2 AND 40),
  admin_key         TEXT        NOT NULL,
  date_range_start  DATE        NOT NULL DEFAULT CURRENT_DATE,
  date_range_end    DATE        NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '14 days'),
  status            TEXT        NOT NULL DEFAULT 'open'
                                CHECK (status IN ('open', 'completed', 'expired')),
  selected_slot     JSONB,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at        TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days')
);

-- ─── PARTICIPANTS ─────────────────────────────────────────────────────────────
CREATE TABLE participants (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id     UUID        NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  name        TEXT        NOT NULL CHECK (char_length(name) BETWEEN 2 AND 40),
  status      TEXT        NOT NULL DEFAULT 'pending'
                          CHECK (status IN ('pending', 'confirmed')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── AVAILABILITIES ──────────────────────────────────────────────────────────
CREATE TABLE availabilities (
  id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id      UUID        NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  room_id             UUID        NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  input_type          TEXT        NOT NULL
                                  CHECK (input_type IN ('text', 'photo', 'voice', 'calendar')),
  raw_input           TEXT,
  extracted_slots     JSONB       NOT NULL DEFAULT '[]',
  confirmed_by_user   BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── INDEXES ─────────────────────────────────────────────────────────────────
CREATE INDEX idx_participants_room_id     ON participants(room_id);
CREATE INDEX idx_availabilities_room_id  ON availabilities(room_id);
CREATE INDEX idx_availabilities_part_id  ON availabilities(participant_id);

-- ─── ENABLE REALTIME ─────────────────────────────────────────────────────────
-- Run in Supabase Dashboard: Database → Replication → enable for:
-- ✓ rooms
-- ✓ participants
-- ✓ availabilities

-- ─── ROW LEVEL SECURITY ──────────────────────────────────────────────────────
ALTER TABLE rooms          ENABLE ROW LEVEL SECURITY;
ALTER TABLE participants   ENABLE ROW LEVEL SECURITY;
ALTER TABLE availabilities ENABLE ROW LEVEL SECURITY;

-- Rooms: public read, public create, public update (admin_key validated in app logic)
CREATE POLICY "rooms_select" ON rooms FOR SELECT USING (true);
CREATE POLICY "rooms_insert" ON rooms FOR INSERT WITH CHECK (true);
CREATE POLICY "rooms_update" ON rooms FOR UPDATE USING (true);

-- Participants: public read and insert
CREATE POLICY "participants_select" ON participants FOR SELECT USING (true);
CREATE POLICY "participants_insert" ON participants FOR INSERT WITH CHECK (true);
CREATE POLICY "participants_update" ON participants FOR UPDATE USING (true);

-- Availabilities: public read, insert, and delete (delete used on room close)
CREATE POLICY "availabilities_select" ON availabilities FOR SELECT USING (true);
CREATE POLICY "availabilities_insert" ON availabilities FOR INSERT WITH CHECK (true);
CREATE POLICY "availabilities_update" ON availabilities FOR UPDATE USING (true);
CREATE POLICY "availabilities_delete" ON availabilities FOR DELETE USING (true);
```

---

## 3. API Routes

All routes return `ApiResponse<T>` = `{ data: T | null, error: string | null }`.
HTTP status codes: 200 success, 400 bad request, 403 forbidden, 404 not found, 500 server error.

---

### POST `/api/rooms`
Creates a new room.

**Request body**:
```typescript
{
  name: string              // room name
  organizer_name: string    // organizer display name
  date_range_start: string  // "YYYY-MM-DD"
  date_range_end: string    // "YYYY-MM-DD"
}
```

**Response**:
```typescript
{
  data: {
    id: string        // UUID of created room
    admin_key: string // secret key — show once, store in URL
  }
  error: null
}
```

**Logic**:
1. Validate all fields present and within constraints
2. Generate `admin_key = crypto.randomUUID()`
3. Insert into `rooms`
4. Return `{ id, admin_key }`

---

### GET `/api/rooms/[id]`
Returns room details with all participants.

**Response**:
```typescript
{
  data: RoomWithParticipants
  error: null
}
```

**Logic**: Join `rooms` + `participants` where `participants.room_id = id`. Order participants by `created_at ASC`.

---

### POST `/api/participants`
Adds a participant to a room.

**Request body**:
```typescript
{
  room_id: string
  name: string
}
```

**Response**:
```typescript
{
  data: { id: string }
  error: null
}
```

**Logic**:
1. Verify room exists and `status === 'open'`
2. Verify `expires_at > NOW()`
3. Insert participant with `status = 'pending'`
4. Return `{ id }`

---

### POST `/api/analyze`
Sends user input to Gemini and returns extracted time slots. Does NOT save to DB.

**Request body**:
```typescript
{
  input_type: 'text' | 'photo' | 'voice'
  content: string           // text: raw string | photo: base64 data URL | voice: base64 audio
  date_range_start: string  // "YYYY-MM-DD"
  date_range_end: string    // "YYYY-MM-DD"
}
```

**Response**:
```typescript
{
  data: {
    extracted_slots: TimeSlot[]
    raw_transcript: string | null  // voice only: the transcription text
  }
  error: null
}
```

---

### POST `/api/availability`
Saves confirmed availability for a participant. Replaces any existing record for that participant.

**Request body**:
```typescript
{
  participant_id: string
  room_id: string
  input_type: 'text' | 'photo' | 'voice' | 'calendar'
  raw_input: string | null
  extracted_slots: TimeSlot[]
}
```

**Response**:
```typescript
{
  data: { id: string }
  error: null
}
```

**Logic**:
1. Delete any existing availability records for this `participant_id`
2. Insert new availability with `confirmed_by_user = true`
3. Update `participants.status = 'confirmed'` where `id = participant_id`
4. Return `{ id }`

---

### POST `/api/results/[id]`
Validates admin key and computes top 3 common slots.

**Request body**: `{ admin_key: string }`

**Response**:
```typescript
{
  data: {
    slots: ComputedSlot[]  // max 3, sorted best first
  }
  error: null
}
```

**Logic**: See Slot Calculator Algorithm section below.

---

### PATCH `/api/rooms/[id]`
Confirms the selected slot and closes the room.

**Request body**:
```typescript
{
  admin_key: string
  selected_slot: TimeSlot
}
```

**Logic**:
1. Validate `admin_key`
2. Update `rooms.status = 'completed'` and `rooms.selected_slot = selected_slot`
3. Delete all rows from `availabilities` where `room_id = id`
4. Return `{ data: { id }, error: null }`

---

### GET `/api/calendar/auth`
Initiates Google OAuth flow.

**Query params**: `room_id`, `participant_id`

**Logic**:
1. Build Google OAuth URL with:
   - `client_id`: `GOOGLE_CLIENT_ID`
   - `redirect_uri`: `[BASE_URL]/api/calendar/callback`
   - `scope`: `https://www.googleapis.com/auth/calendar.readonly`
   - `state`: base64(`{ room_id, participant_id }`)
   - `access_type`: `online`
   - `prompt`: `consent`
2. Redirect to the OAuth URL

---

### GET `/api/calendar/callback`
Handles OAuth callback. Fetches free slots and redirects.

**Query params**: `code`, `state`

**Logic**:
1. Decode `state` to get `room_id` and `participant_id`
2. Exchange `code` for `access_token` via Google token endpoint
3. Fetch room's date range from DB
4. Call Google Calendar freeBusy API for the date range
5. Invert busy blocks → free blocks as `TimeSlot[]`
6. URL-encode slots and redirect to `/sala/[room_id]?participant=[participant_id]&calendar_slots=[encoded]`

---

### POST `/api/calendar/slots`
(Alternative to callback redirect) Returns free slots from Google Calendar.

**Request body**:
```typescript
{
  access_token: string
  date_range_start: string
  date_range_end: string
}
```

**Response**: `{ data: { extracted_slots: TimeSlot[] }, error: null }`

---

## 4. Gemini Prompts (`src/lib/gemini.ts`)

### Text Input Prompt
```
You are an availability extractor for a scheduling app called EasyMeet.

Context:
- Today is {TODAY_DATE} ({TODAY_WEEKDAY}) in Lima, Peru (UTC-5).
- The scheduling window is: {START_DATE} to {END_DATE}.
- User's name: {NAME}

The user wrote: "{USER_INPUT}"

Instructions:
1. Extract every day in the scheduling window ({START_DATE} to {END_DATE}).
2. For each day, determine if the user is available or not based on what they said.
3. If the user doesn't mention a day, assume they are AVAILABLE.
4. If the user mentions being busy or unavailable, mark that day/time as available: false.
5. Be specific with time ranges when mentioned. Use these defaults when vague:
   - "mañana" / "morning": 08:00–12:00
   - "tarde" / "afternoon": 13:00–18:00
   - "noche" / "evening": 18:00–22:00
   - "todo el día" / "all day": 08:00–22:00
6. Split days into multiple slots if availability differs by time of day.

Return ONLY a valid JSON array. No explanation. No markdown. No extra text.
Format: [{"date":"YYYY-MM-DD","start_time":"HH:MM","end_time":"HH:MM","available":true}]

Example output:
[
  {"date":"2026-07-03","start_time":"13:00","end_time":"22:00","available":true},
  {"date":"2026-07-04","start_time":"08:00","end_time":"22:00","available":true},
  {"date":"2026-07-05","start_time":"08:00","end_time":"12:00","available":false}
]
```

### Photo Input Prompt
```
You are an availability extractor for a scheduling app called EasyMeet.

Context:
- Today is {TODAY_DATE} in Lima, Peru (UTC-5).
- The scheduling window is: {START_DATE} to {END_DATE}.

The attached image shows someone's schedule, timetable, or calendar screenshot.

Instructions:
1. Read the image carefully — it may be a university schedule, a Google Calendar screenshot, a handwritten timetable, or a photo of a planner.
2. Identify all BUSY blocks visible in the image (classes, work, appointments, events).
3. For every day in the window ({START_DATE} to {END_DATE}):
   - Mark times with events as available: false
   - Mark all other times as available: true (assume 08:00–22:00 is the day range)
4. If the image is unclear or you cannot read it, return: {"error":"no_se_pudo_leer"}

Return ONLY a valid JSON array or the error object. No explanation. No markdown.
Format: [{"date":"YYYY-MM-DD","start_time":"HH:MM","end_time":"HH:MM","available":true}]
```

### Voice Input — Step 1: Transcription Prompt
```
Transcribe the following audio accurately. The speaker is in Peru and speaking Spanish.
Return ONLY the transcription text, nothing else.
```

### Voice Input — Step 2: Apply Text Prompt
After transcription, use the same Text Input Prompt with `raw_transcript` as `USER_INPUT`.

---

## 5. Slot Calculator Algorithm (`src/lib/slot-calculator.ts`)

```typescript
function calculateTopSlots(
  availabilities: Availability[],
  participants: Participant[],
  dateRangeStart: string,
  dateRangeEnd: string
): ComputedSlot[] {

  const confirmedParticipants = participants.filter(p => p.status === 'confirmed')
  const total = confirmedParticipants.length

  if (total === 0) return []

  // Step 1: Build 30-minute grid for the entire date range
  const blocks: Map<string, number> = new Map() // key: "YYYY-MM-DD HH:MM", value: count of available participants

  for (const avail of availabilities) {
    for (const slot of avail.extracted_slots) {
      if (!slot.available) continue

      // Walk through 30-minute increments within this slot
      const start = parseTime(slot.date, slot.start_time)
      const end   = parseTime(slot.date, slot.end_time)
      let current = start

      while (current < end) {
        const key = formatBlockKey(current)
        blocks.set(key, (blocks.get(key) ?? 0) + 1)
        current = addMinutes(current, 30)
      }
    }
  }

  // Step 2: Keep only blocks where ALL participants are available
  const universalBlocks: Date[] = []
  for (const [key, count] of blocks.entries()) {
    if (count === total) {
      universalBlocks.push(parseBlockKey(key))
    }
  }

  universalBlocks.sort((a, b) => a.getTime() - b.getTime())

  // Step 3: Merge consecutive 30-min blocks into contiguous windows
  const windows: { start: Date; end: Date }[] = []
  for (const block of universalBlocks) {
    const last = windows[windows.length - 1]
    if (last && block.getTime() === last.end.getTime()) {
      last.end = addMinutes(block, 30)
    } else {
      windows.push({ start: block, end: addMinutes(block, 30) })
    }
  }

  // Step 4: Filter windows shorter than 60 minutes
  const validWindows = windows.filter(w =>
    (w.end.getTime() - w.start.getTime()) >= 60 * 60 * 1000
  )

  // Step 5: Rank — prefer longer windows, then prefer 17:00–22:00 time of day
  validWindows.sort((a, b) => {
    const durationDiff = (b.end.getTime() - b.start.getTime()) - (a.end.getTime() - a.start.getTime())
    if (durationDiff !== 0) return durationDiff
    // Prefer evening slots
    const aEvening = a.start.getHours() >= 17 ? 1 : 0
    const bEvening = b.start.getHours() >= 17 ? 1 : 0
    return bEvening - aEvening
  })

  // Step 6: Return top 3
  return validWindows.slice(0, 3).map(w => ({
    date: formatDate(w.start),             // "YYYY-MM-DD"
    start_time: formatTime(w.start),       // "HH:MM"
    end_time: formatTime(w.end),           // "HH:MM"
    duration_minutes: (w.end.getTime() - w.start.getTime()) / 60000,
    participants_available: total,
    total_participants: total,
  }))
}
```

---

## 6. Supabase Realtime Subscriptions

### Organizer Dashboard — watch participant status changes
```typescript
// In /sala/[id]/admin/page.tsx (client component)
useEffect(() => {
  const channel = supabase
    .channel(`room-${roomId}-participants`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'participants',
        filter: `room_id=eq.${roomId}`,
      },
      (payload) => {
        // Update local participants state
        setParticipants(prev => updateParticipantInList(prev, payload))
      }
    )
    .subscribe()

  return () => { supabase.removeChannel(channel) }
}, [roomId])
```

### Participant success screen — watch other participants confirming
Same pattern, same table, same filter. Participant sees list update as others confirm.

---

## 7. Google Calendar — FreeBusy API Call

```typescript
// In src/lib/google-calendar.ts
async function getFreeSlotsFromCalendar(
  accessToken: string,
  dateStart: string,
  dateEnd: string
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

  const data = await response.json()
  const busyBlocks: { start: string; end: string }[] = data.calendars.primary.busy

  // Invert busy blocks → free blocks
  return invertBusyToFree(busyBlocks, dateStart, dateEnd)
}
```

---

## 8. Utility Functions (`src/lib/utils.ts`)

```typescript
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

// Tailwind class merger
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Format date for display: "2026-07-04" → "viernes 4 de julio"
export function formatDateDisplay(dateStr: string): string {
  const date = new Date(dateStr + 'T12:00:00-05:00')
  return date.toLocaleDateString('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'America/Lima',
  })
}

// Format time for display: "18:00" → "6:00 PM"
export function formatTimeDisplay(timeStr: string): string {
  const [h, m] = timeStr.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 || 12
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`
}

// Get today's date in Lima timezone as "YYYY-MM-DD"
export function getTodayLima(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' })
}

// Generate admin key
export function generateAdminKey(): string {
  return crypto.randomUUID()
}
```

---

## 9. Environment Setup Checklist

Before writing any code, complete this checklist:

**Supabase**
- [ ] Create project at supabase.com
- [ ] Run all SQL from Section 2 in SQL Editor
- [ ] Enable Realtime for `rooms`, `participants`, `availabilities` in Dashboard → Database → Replication
- [ ] Copy `Project URL` and `anon public key` from Settings → API

**Google Cloud**
- [ ] Create project at console.cloud.google.com
- [ ] Enable "Google Calendar API"
- [ ] Create OAuth 2.0 credentials (Web application)
- [ ] Add authorized redirect URI: `http://localhost:3000/api/calendar/callback`
- [ ] Add test users: email addresses of everyone who will test the app
- [ ] Copy `Client ID` and `Client Secret`

**Google AI Studio**
- [ ] Get API key at aistudio.google.com
- [ ] Verify Gemini 1.5 Flash is accessible

**Vercel (for deployment)**
- [ ] Create account at vercel.com
- [ ] Connect GitHub repo after first commit
- [ ] Add all env vars in Vercel project settings
- [ ] Add production redirect URI to Google OAuth: `https://[your-domain].vercel.app/api/calendar/callback`

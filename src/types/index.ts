export type TimeSlot = {
  date: string        // "YYYY-MM-DD"
  start_time: string  // "HH:MM" 24-hour
  end_time: string    // "HH:MM" 24-hour
  available: boolean
}

export type AnalysisResult = {
  slots: TimeSlot[]
  invalid_input?: true
  invalid_reason?: string
  needs_clarification?: true
  clarification_question?: string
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

'use client'

// TODO (F5): implement Google OAuth flow and slot review
type Props = {
  roomId: string
  participantId: string
}

export default function CalendarConnect({ roomId, participantId }: Props) {
  return (
    <div className="space-y-4">
      <p className="font-body text-sm text-gray-600">
        Conecta tu calendario y EasyMeet detectará automáticamente cuándo estás libre.
      </p>
      <a
        href={`/api/calendar/auth?room_id=${roomId}&participant_id=${participantId}`}
        className="flex items-center justify-center gap-2 border-2 border-gray-200 rounded-xl px-6 py-3 font-display font-bold text-navy hover:border-coral transition-colors duration-150"
      >
        Conectar Google Calendar
      </a>
    </div>
  )
}

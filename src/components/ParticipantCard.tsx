import type { Participant } from '@/types'

type Props = {
  participant: Pick<Participant, 'id' | 'name' | 'status'>
}

export default function ParticipantCard({ participant }: Props) {
  const initials = participant.name
    .split(' ')
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('')

  return (
    <div className="flex items-center gap-3 bg-white rounded-2xl border border-gray-200 p-4">
      <div className="w-10 h-10 rounded-full bg-navy text-white font-display font-bold flex items-center justify-center text-sm flex-shrink-0">
        {initials}
      </div>
      <span className="font-body font-medium text-navy flex-1">{participant.name}</span>
      <span
        className={`w-3 h-3 rounded-full flex-shrink-0 ${
          participant.status === 'confirmed' ? 'bg-green-500' : 'bg-amber-400'
        }`}
        title={participant.status === 'confirmed' ? 'Confirmado' : 'Pendiente'}
      />
    </div>
  )
}

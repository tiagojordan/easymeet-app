import type { ComputedSlot } from '@/types'
import { formatDateDisplay, formatTimeDisplay } from '@/lib/utils'

type Props = {
  slot: ComputedSlot
  rank: 1 | 2 | 3
  selected: boolean
  onSelect: () => void
}

export default function ResultCard({ slot, rank, selected, onSelect }: Props) {
  const isBest = rank === 1

  return (
    <button
      onClick={onSelect}
      className={`w-full text-left rounded-2xl p-6 transition-all duration-200 border-2
        ${isBest
          ? 'bg-coral text-white border-coral'
          : `bg-white text-navy border-gray-200 hover:border-coral`
        }
        ${selected && !isBest ? 'border-coral' : ''}
      `}
    >
      {isBest && (
        <p className="font-display font-bold text-sm mb-2 opacity-90">✨ Mejor opción</p>
      )}
      {!isBest && (
        <span className="font-display font-bold text-sm text-gray-400 mb-2 block">#{rank}</span>
      )}
      <p className="font-display font-bold text-xl capitalize">
        {formatDateDisplay(slot.date)}
      </p>
      <p className={`font-body text-sm mt-1 ${isBest ? 'opacity-90' : 'text-gray-600'}`}>
        {formatTimeDisplay(slot.start_time)} – {formatTimeDisplay(slot.end_time)}
      </p>
      <p className={`font-body text-xs mt-2 ${isBest ? 'opacity-80' : 'text-green-600'}`}>
        ✓ Todos disponibles
      </p>
    </button>
  )
}

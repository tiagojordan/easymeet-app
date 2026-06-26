'use client'

import type { TimeSlot } from '@/types'
import { formatDateDisplay, formatTimeDisplay } from '@/lib/utils'

// TODO (F6): implement edit mode with toggles and time pickers
type Props = {
  slots: TimeSlot[]
  onConfirm: (slots: TimeSlot[]) => void
  onEdit: () => void
  loading: boolean
}

export default function ConfirmationCard({ slots, onConfirm, onEdit, loading }: Props) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
      <h3 className="font-display font-bold text-navy text-lg">Esto es lo que entendí:</h3>
      <ul className="space-y-2">
        {slots.map((slot, i) => (
          <li key={i} className="flex items-center gap-2 font-body text-sm">
            <span>{slot.available ? '✅' : '❌'}</span>
            <span>
              {formatDateDisplay(slot.date)} · {formatTimeDisplay(slot.start_time)} – {formatTimeDisplay(slot.end_time)}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex gap-3">
        <button
          onClick={() => onConfirm(slots)}
          disabled={loading}
          className="flex-1 bg-coral hover:bg-coral-hover text-white font-display font-bold rounded-xl px-6 py-3 transition-colors duration-150"
        >
          {loading ? 'Guardando...' : 'Sí, está correcto ✓'}
        </button>
        <button
          onClick={onEdit}
          disabled={loading}
          className="border-2 border-coral text-coral font-display font-bold rounded-xl px-6 py-3 transition-colors duration-150"
        >
          Editar
        </button>
      </div>
    </div>
  )
}

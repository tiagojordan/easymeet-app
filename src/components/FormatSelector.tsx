'use client'

// Tab selector for the 4 availability input formats
export type AvailabilityFormat = 'text' | 'photo' | 'voice' | 'calendar'

const TABS: { id: AvailabilityFormat; label: string }[] = [
  { id: 'text',     label: '✏️ Texto' },
  { id: 'photo',    label: '📷 Foto' },
  { id: 'voice',    label: '🎙 Voz' },
  { id: 'calendar', label: '📅 Google Calendar' },
]

type Props = {
  active: AvailabilityFormat
  onChange: (format: AvailabilityFormat) => void
}

export default function FormatSelector({ active, onChange }: Props) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {TABS.map(tab => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`whitespace-nowrap px-4 py-2 rounded-xl font-display font-bold text-sm transition-all duration-200
            ${active === tab.id
              ? 'bg-coral text-white'
              : 'bg-gray-100 text-navy hover:bg-gray-200'
            }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}

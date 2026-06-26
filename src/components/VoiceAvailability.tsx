'use client'

// TODO (F5): implement mic recording, waveform, countdown timer
type Props = {
  onSubmit: (audioBlob: Blob) => void
  loading: boolean
}

export default function VoiceAvailability({ onSubmit, loading }: Props) {
  return (
    <div className="space-y-4 text-center">
      <button className="w-20 h-20 rounded-full bg-coral hover:bg-coral-hover text-white text-3xl mx-auto flex items-center justify-center transition-colors duration-150">
        🎙
      </button>
      <p className="font-body text-sm text-gray-500">Toca para grabar · máximo 60 segundos</p>
    </div>
  )
}

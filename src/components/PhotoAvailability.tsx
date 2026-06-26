'use client'

// TODO (F5): implement drag-and-drop, preview, and file validation
type Props = {
  onSubmit: (file: File) => void
  loading: boolean
}

export default function PhotoAvailability({ onSubmit, loading }: Props) {
  return (
    <div className="space-y-4">
      <div className="border-2 border-dashed border-gray-300 rounded-2xl p-10 text-center text-gray-500 font-body text-sm">
        <p>Arrastra tu horario aquí</p>
        <p className="text-xs mt-1">o toca para subir</p>
      </div>
      <button
        disabled={loading}
        className="w-full bg-coral hover:bg-coral-hover text-white font-display font-bold rounded-xl px-6 py-3 transition-colors duration-150"
      >
        {loading ? 'Analizando...' : 'Analizar foto →'}
      </button>
    </div>
  )
}

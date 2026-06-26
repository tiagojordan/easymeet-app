'use client'

// TODO (F5): implement cycling placeholder + submit
type Props = {
  onSubmit: (text: string) => void
  loading: boolean
}

export default function TextAvailability({ onSubmit, loading }: Props) {
  return (
    <div className="space-y-4">
      <textarea
        className="w-full min-h-[120px] border-2 border-gray-200 focus:border-coral rounded-xl px-4 py-3 outline-none transition-colors resize-none font-body text-sm"
        placeholder="Puedo el jueves de tarde..."
        disabled={loading}
      />
      <button
        onClick={() => onSubmit('')}
        disabled={loading}
        className="w-full bg-coral hover:bg-coral-hover text-white font-display font-bold rounded-xl px-6 py-3 transition-colors duration-150"
      >
        {loading ? 'Analizando...' : 'Analizar →'}
      </button>
    </div>
  )
}

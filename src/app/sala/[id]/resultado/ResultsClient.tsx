'use client'

import { useState, useEffect } from 'react'
import { formatDateDisplay, formatTimeDisplay } from '@/lib/utils'
import type { ApiResponse, ComputedSlot, TimeSlot } from '@/types'

// ─── Types ────────────────────────────────────────────────────────────────────

type PageState =
  | { kind: 'loading' }
  | { kind: 'results'; slots: ComputedSlot[]; selectedIdx: number | null }
  | { kind: 'done'; date: string; start_time: string; end_time: string }
  | { kind: 'error'; message: string }

type Props = {
  roomId: string
  roomName: string
  adminKey: string
  completedSlot: TimeSlot | null
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (m === 0) return h === 1 ? '1 hora' : `${h} horas`
  return `${h}h ${m}min`
}

function Spinner({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      className={`animate-spin ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
    </svg>
  )
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  )
}

// ─── Slot card ────────────────────────────────────────────────────────────────

function SlotCard({
  slot,
  rank,
  selected,
  onClick,
  disabled,
}: {
  slot: ComputedSlot
  rank: number
  selected: boolean
  onClick: () => void
  disabled: boolean
}) {
  const isBest = rank === 1
  const dateLabel = formatDateDisplay(slot.date)
  const timeLabel = `${formatTimeDisplay(slot.start_time)} – ${formatTimeDisplay(slot.end_time)}`
  const durationLabel = formatDuration(slot.duration_minutes)
  const peopleLabel = slot.total_participants === 1
    ? '1 persona disponible'
    : `${slot.total_participants} personas disponibles`

  if (isBest) {
    return (
      <button
        onClick={onClick}
        disabled={disabled}
        className={[
          'w-full text-left bg-gradient-to-br from-coral to-peach rounded-2xl p-6 transition-all duration-150',
          selected
            ? 'ring-4 ring-offset-2 ring-navy shadow-xl scale-[1.01]'
            : 'shadow-lg shadow-coral/20 hover:shadow-xl hover:shadow-coral/30 hover:scale-[1.01]',
          disabled ? 'cursor-not-allowed opacity-90' : 'cursor-pointer',
        ].join(' ')}
      >
        <div className="flex items-start justify-between gap-2 mb-3">
          <span className="font-display font-bold text-white text-sm opacity-90">
            ✨ Mejor opción
          </span>
          {selected && (
            <span className="bg-white/20 text-white font-display font-bold text-xs px-2 py-0.5 rounded-full">
              Seleccionado
            </span>
          )}
        </div>
        <p className="font-display font-black text-white text-xl leading-tight capitalize">
          {dateLabel}
        </p>
        <p className="font-body text-white/90 text-sm mt-1">
          {timeLabel} · {durationLabel}
        </p>
        <div className="mt-3 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-white/80 flex-shrink-0" />
          <span className="font-body text-white/80 text-xs">{peopleLabel}</span>
        </div>
      </button>
    )
  }

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={[
        'w-full text-left bg-white rounded-2xl p-5 transition-all duration-150',
        selected
          ? 'border-2 border-coral shadow-md shadow-coral/10 scale-[1.01]'
          : 'border border-gray-200 hover:border-coral/40 hover:shadow-sm',
        disabled ? 'cursor-not-allowed' : 'cursor-pointer',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <span className="font-display font-bold text-gray-400 text-xs bg-gray-100 px-2 py-0.5 rounded-full">
          #{rank}
        </span>
        {selected && (
          <span className="font-display font-bold text-coral text-xs bg-coral/10 px-2 py-0.5 rounded-full">
            Seleccionado
          </span>
        )}
      </div>
      <p className="font-display font-bold text-navy text-lg leading-tight capitalize">
        {dateLabel}
      </p>
      <p className="font-body text-gray-500 text-sm mt-0.5">
        {timeLabel} · {durationLabel}
      </p>
      <div className="mt-2.5 flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-green-400 flex-shrink-0" />
        <span className="font-body text-gray-400 text-xs">{peopleLabel}</span>
      </div>
    </button>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ResultsClient({
  roomId,
  roomName,
  adminKey,
  completedSlot,
}: Props) {
  const initialState: PageState = completedSlot
    ? {
        kind: 'done',
        date: completedSlot.date,
        start_time: completedSlot.start_time,
        end_time: completedSlot.end_time,
      }
    : { kind: 'loading' }

  const [state, setState] = useState<PageState>(initialState)
  const [isConfirming, setIsConfirming] = useState(false)
  const [confirmError, setConfirmError] = useState<string | null>(null)

  // Load results from slot calculator
  useEffect(() => {
    if (state.kind !== 'loading') return

    async function load() {
      const res = await fetch(`/api/results/${roomId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ admin_key: adminKey }),
      })
      const json = (await res.json()) as ApiResponse<{ slots: ComputedSlot[] }>

      if (!res.ok || json.error || !json.data) {
        setState({ kind: 'error', message: json.error ?? 'No pudimos calcular los horarios.' })
        return
      }

      setState({ kind: 'results', slots: json.data.slots, selectedIdx: null })
    }

    load().catch(() =>
      setState({ kind: 'error', message: 'Error de conexión. Recarga la página.' }),
    )
  }, [state.kind, roomId, adminKey])

  async function handleConfirm() {
    if (state.kind !== 'results' || state.selectedIdx === null) return
    const slot = state.slots[state.selectedIdx]

    setIsConfirming(true)
    setConfirmError(null)

    try {
      const res = await fetch(`/api/rooms/${roomId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          admin_key: adminKey,
          selected_slot: {
            date: slot.date,
            start_time: slot.start_time,
            end_time: slot.end_time,
            available: true,
          },
        }),
      })

      const json = (await res.json()) as ApiResponse<{ id: string }>

      if (!res.ok || json.error) {
        setConfirmError(json.error ?? 'Error al confirmar. Inténtalo de nuevo.')
        return
      }

      setState({ kind: 'done', date: slot.date, start_time: slot.start_time, end_time: slot.end_time })
    } catch {
      setConfirmError('Error de conexión. Inténtalo de nuevo.')
    } finally {
      setIsConfirming(false)
    }
  }

  // ── Loading ────────────────────────────────────────────────────────────────
  if (state.kind === 'loading') {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-10 flex flex-col items-center gap-4 shadow-sm">
        <Spinner className="w-8 h-8 text-coral" />
        <p className="font-body text-gray-600 text-sm">Calculando los mejores horarios...</p>
      </div>
    )
  }

  // ── Error ──────────────────────────────────────────────────────────────────
  if (state.kind === 'error') {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center shadow-sm">
        <p className="text-4xl mb-3">⚠️</p>
        <p className="font-display font-bold text-navy text-base mb-1">Algo salió mal</p>
        <p className="font-body text-gray-500 text-sm mb-5">{state.message}</p>
        <button
          onClick={() => setState({ kind: 'loading' })}
          className="font-body text-sm text-coral hover:underline"
        >
          Intentar de nuevo
        </button>
      </div>
    )
  }

  // ── Done ───────────────────────────────────────────────────────────────────
  if (state.kind === 'done') {
    const dateLabel = formatDateDisplay(state.date)
    const timeLabel = `${formatTimeDisplay(state.start_time)} – ${formatTimeDisplay(state.end_time)}`
    const waText = encodeURIComponent(
      `¡Quedamos el ${dateLabel} a las ${formatTimeDisplay(state.start_time)}! 🎉 ${roomName}`,
    )

    return (
      <div className="space-y-4">
        <div className="bg-gradient-to-br from-coral to-peach rounded-2xl p-8 text-center shadow-lg shadow-coral/20">
          <p className="text-5xl mb-4">🎉</p>
          <h2 className="font-display font-black text-white text-2xl leading-tight">
            ¡Quedaron para el
          </h2>
          <p className="font-display font-black text-white text-2xl leading-tight capitalize">
            {dateLabel}!
          </p>
          <p className="font-body text-white/90 text-base mt-2">{timeLabel}</p>
        </div>

        <a
          href={`https://wa.me/?text=${waText}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full border-2 border-[#25D366] text-[#25D366] hover:bg-[#25D366] hover:text-white font-display font-bold rounded-xl px-6 py-3.5 text-base transition-colors duration-150"
        >
          <WhatsAppIcon />
          Compartir por WhatsApp
        </a>
      </div>
    )
  }

  // ── Results ────────────────────────────────────────────────────────────────
  const { slots, selectedIdx } = state
  const selectedSlot = selectedIdx !== null ? slots[selectedIdx] : null

  // 0 slots
  if (slots.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center shadow-sm">
        <p className="text-4xl mb-3">😓</p>
        <p className="font-display font-bold text-navy text-base mb-2">
          No encontramos horarios en común
        </p>
        <p className="font-body text-gray-500 text-sm leading-relaxed">
          Ningún bloque de tiempo encaja para todos los participantes confirmados.
          Considera ampliar el rango de fechas o pedirle a los participantes que revisen su disponibilidad.
        </p>
      </div>
    )
  }

  // Confirm button label
  const confirmLabel = isConfirming
    ? 'Confirmando...'
    : selectedSlot
    ? `Confirmar ${formatDateDisplay(selectedSlot.date)} · ${formatTimeDisplay(selectedSlot.start_time)}`
    : 'Selecciona un horario para continuar'

  return (
    <div className="space-y-4">
      {/* Partial results note */}
      {slots.length < 3 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5">
          <p className="font-body text-amber-700 text-sm">
            Solo encontramos {slots.length === 1 ? '1 horario' : `${slots.length} horarios`} en común.
          </p>
        </div>
      )}

      {/* Slot cards */}
      <div className="space-y-3">
        {slots.map((slot, i) => (
          <SlotCard
            key={`${slot.date}-${slot.start_time}`}
            slot={slot}
            rank={i + 1}
            selected={selectedIdx === i}
            onClick={() =>
              setState({
                kind: 'results',
                slots,
                selectedIdx: selectedIdx === i ? null : i,
              })
            }
            disabled={isConfirming}
          />
        ))}
      </div>

      {/* Confirmation error */}
      {confirmError && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <p className="font-body text-red-600 text-sm">{confirmError}</p>
        </div>
      )}

      {/* Confirm button */}
      <button
        onClick={handleConfirm}
        disabled={selectedIdx === null || isConfirming}
        className={[
          'w-full font-display font-bold rounded-xl px-6 py-3.5 text-base transition-all duration-150 flex items-center justify-center gap-2',
          selectedIdx !== null && !isConfirming
            ? 'bg-coral hover:bg-coral-hover text-white shadow-md shadow-coral/20'
            : 'bg-gray-100 text-gray-400 cursor-not-allowed',
        ].join(' ')}
      >
        {isConfirming && <Spinner />}
        <span className="truncate">{confirmLabel}</span>
      </button>
    </div>
  )
}

'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js'
import { createBrowserClient } from '@/lib/supabase-browser'
import { formatDateDisplay } from '@/lib/utils'
import type { RoomWithParticipants, Participant, ApiResponse } from '@/types'

// ─── Types ────────────────────────────────────────────────────────────────────

type ParticipantRow = Pick<Participant, 'id' | 'name' | 'status'>

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('')
}

const STATUS_LABEL  = { open: 'Abierta',     completed: 'Completada', expired: 'Vencida'  }
const STATUS_STYLE  = { open: 'bg-green-100 text-green-700', completed: 'bg-blue-100 text-blue-700', expired: 'bg-gray-100 text-gray-500' }

// ─── WhatsApp icon ────────────────────────────────────────────────────────────

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  )
}

// ─── Component ────────────────────────────────────────────────────────────────

type Props = {
  room: RoomWithParticipants
  adminKey: string
}

export default function AdminDashboard({ room, adminKey }: Props) {
  const router = useRouter()
  const [participants, setParticipants] = useState<ParticipantRow[]>(room.participants)
  const [copied, setCopied] = useState(false)
  const [addingAvailability, setAddingAvailability] = useState(false)
  const [addAvailabilityError, setAddAvailabilityError] = useState<string | null>(null)

  // Persist so the organizer can return to this dashboard from the participant success screen
  useEffect(() => {
    localStorage.setItem(`easymeet_admin_${room.id}`, adminKey)
  }, [room.id, adminKey])

  const participantUrl = `${process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'}/sala/${room.id}`

  // ── Realtime subscription ────────────────────────────────────────────────
  useEffect(() => {
    const supabase = createBrowserClient()

    const channel = supabase
      .channel(`room-${room.id}-participants`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'participants',
          filter: `room_id=eq.${room.id}`,
        },
        (payload: RealtimePostgresChangesPayload<ParticipantRow>) => {
          setParticipants(prev => {
            if (payload.eventType === 'INSERT') {
              const p = payload.new as ParticipantRow
              // avoid duplicates on reconnect
              if (prev.some(x => x.id === p.id)) return prev
              return [...prev, p]
            }
            if (payload.eventType === 'UPDATE') {
              const p = payload.new as ParticipantRow
              return prev.map(x => (x.id === p.id ? p : x))
            }
            if (payload.eventType === 'DELETE') {
              const old = payload.old as { id: string }
              return prev.filter(x => x.id !== old.id)
            }
            return prev
          })
        },
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [room.id])

  // ── Derived state ────────────────────────────────────────────────────────
  const confirmed   = participants.filter(p => p.status === 'confirmed').length
  const total       = participants.length
  const allConfirmed = total > 0 && confirmed === total
  const progressPct  = total > 0 ? (confirmed / total) * 100 : 0

  // ── Handlers ─────────────────────────────────────────────────────────────
  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(participantUrl)
    } catch {
      // fallback: select the read-only input (already visible to user)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleAddAvailability() {
    setAddAvailabilityError(null)
    setAddingAvailability(true)
    try {
      const res = await fetch('/api/participants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room_id: room.id, name: room.organizer_name }),
      })
      const json = (await res.json()) as ApiResponse<{ id: string }>
      if (!res.ok || json.error || !json.data) {
        setAddAvailabilityError(json.error ?? 'No pudimos crear tu participante. Inténtalo de nuevo.')
        return
      }
      router.push(`/sala/${room.id}?participant=${json.data.id}&admin_key=${adminKey}`)
    } catch {
      setAddAvailabilityError('Error de conexión. Inténtalo de nuevo.')
    } finally {
      setAddingAvailability(false)
    }
  }

  const waText = encodeURIComponent(
    `Te invito a coordinar nuestra reunión por EasyMeet: ${participantUrl}`,
  )

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-cream">

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <header className="bg-white border-b border-gray-100">
        <div className="max-w-3xl mx-auto px-4 py-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="font-display font-black text-navy text-2xl md:text-3xl leading-tight truncate">
                {room.name}
              </h1>
              <p className="font-body text-gray-500 text-sm mt-1">
                Organiza:{' '}
                <span className="font-medium text-navy">{room.organizer_name}</span>
                {' · '}
                <span className="capitalize">{formatDateDisplay(room.date_range_start)}</span>
                {' — '}
                <span className="capitalize">{formatDateDisplay(room.date_range_end)}</span>
              </p>
            </div>
            <span
              className={`flex-shrink-0 font-body text-xs font-semibold px-3 py-1 rounded-full mt-1 ${STATUS_STYLE[room.status]}`}
            >
              {STATUS_LABEL[room.status]}
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-5">

        {/* ── Participant link panel ────────────────────────────────────── */}
        <section className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
          <h2 className="font-display font-bold text-navy text-base">
            Comparte este link con tu grupo
          </h2>

          {/* Copyable URL */}
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={participantUrl}
              aria-label="Link de participantes"
              className="flex-1 min-w-0 border-2 border-gray-200 rounded-xl px-4 py-2.5 font-body text-sm text-gray-600 bg-gray-50 outline-none"
            />
            <button
              onClick={handleCopy}
              className={`flex-shrink-0 px-4 py-2.5 rounded-xl font-display font-bold text-sm transition-all duration-150
                ${copied
                  ? 'bg-green-500 text-white'
                  : 'bg-navy hover:bg-navy-light text-white'
                }`}
            >
              {copied ? '¡Copiado! ✓' : 'Copiar link'}
            </button>
          </div>

          {/* WhatsApp share */}
          <a
            href={`https://wa.me/?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 border-2 border-[#25D366] text-[#25D366] hover:bg-[#25D366] hover:text-white font-display font-bold rounded-xl px-6 py-2.5 text-sm transition-colors duration-150 w-full"
          >
            <WhatsAppIcon />
            Compartir por WhatsApp
          </a>
        </section>

        {/* ── Add organizer availability ────────────────────────────────── */}
        <section className="bg-white rounded-2xl border border-gray-200 p-6 space-y-3">
          <div className="flex items-start gap-3">
            <span className="text-2xl flex-shrink-0">📅</span>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-navy text-base leading-tight">
                Agrega tu disponibilidad
              </h2>
              <p className="font-body text-gray-500 text-sm mt-0.5">
                Como organizador, también necesitas indicar cuándo puedes.
              </p>
            </div>
          </div>

          {addAvailabilityError && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <p className="font-body text-red-600 text-sm">{addAvailabilityError}</p>
            </div>
          )}

          <button
            onClick={handleAddAvailability}
            disabled={addingAvailability}
            className="w-full flex items-center justify-center gap-2 bg-coral hover:bg-coral-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-display font-bold rounded-xl px-6 py-3 text-sm transition-colors duration-150"
          >
            {addingAvailability ? (
              <>
                <svg className="animate-spin w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Abriendo formulario...
              </>
            ) : (
              'Agregar mi disponibilidad →'
            )}
          </button>
        </section>

        {/* ── Participants panel ────────────────────────────────────────── */}
        <section className="bg-white rounded-2xl border border-gray-200 p-6 space-y-5">

          {/* Progress header */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-navy text-base">
                {allConfirmed
                  ? '¡Todos listos! 🎉'
                  : total === 0
                  ? 'Participantes'
                  : `${confirmed} de ${total} confirmaron`}
              </h2>
              {total > 0 && (
                <span className="font-body text-xs text-gray-400 tabular-nums">
                  {confirmed}/{total}
                </span>
              )}
            </div>
            {total > 0 && (
              <div className="bg-gray-100 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-coral h-2 rounded-full transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            )}
          </div>

          {/* Empty state */}
          {total === 0 && (
            <div className="py-10 text-center">
              <p className="text-4xl mb-3">👋</p>
              <p className="font-display font-bold text-navy text-base mb-1">
                Aún nadie ha entrado
              </p>
              <p className="font-body text-gray-500 text-sm max-w-xs mx-auto">
                Comparte el link con tu grupo para que puedan indicar cuándo pueden.
              </p>
            </div>
          )}

          {/* Participant list */}
          {total > 0 && (
            <ul className="divide-y divide-gray-50 -mx-6 px-6">
              {participants.map(p => (
                <li key={p.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="w-9 h-9 rounded-full bg-navy flex items-center justify-center text-white font-display font-bold text-sm flex-shrink-0 select-none">
                    {getInitials(p.name)}
                  </div>
                  <span className="font-body font-medium text-navy flex-1 truncate">
                    {p.name}
                  </span>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <div
                      className={`w-2.5 h-2.5 rounded-full ${
                        p.status === 'confirmed' ? 'bg-green-500' : 'bg-amber-400'
                      }`}
                    />
                    <span
                      className={`font-body text-xs ${
                        p.status === 'confirmed' ? 'text-green-600' : 'text-amber-500'
                      }`}
                    >
                      {p.status === 'confirmed' ? 'Confirmado' : 'Pendiente'}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {/* All confirmed CTA */}
          {allConfirmed && (
            <Link
              href={`/sala/${room.id}/resultado?key=${adminKey}`}
              className="flex items-center justify-center w-full bg-coral hover:bg-coral-hover text-white font-display font-bold rounded-xl px-6 py-3.5 text-base transition-colors duration-150"
            >
              Ver los mejores horarios →
            </Link>
          )}

        </section>

      </main>
    </div>
  )
}

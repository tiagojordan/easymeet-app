'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Logo from '@/components/Logo'
import type { ApiResponse } from '@/types'

function Spinner() {
  return (
    <svg
      className="animate-spin w-4 h-4"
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

type Props = {
  roomId: string
  roomName: string
  organizerName: string
  confirmedCount: number
}

export default function EntryForm({ roomId, roomName, organizerName, confirmedCount }: Props) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [touched, setTouched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)

  const nameError =
    name.trim().length === 0
      ? 'Tu nombre es requerido.'
      : name.trim().length < 2
      ? 'Mínimo 2 caracteres.'
      : name.trim().length > 40
      ? 'Máximo 40 caracteres.'
      : null

  const showError = touched && Boolean(nameError)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (nameError) return

    setLoading(true)
    setApiError(null)

    try {
      const res = await fetch('/api/participants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room_id: roomId, name: name.trim() }),
      })

      const json = (await res.json()) as ApiResponse<{ id: string }>

      if (!res.ok || json.error || !json.data) {
        setApiError(json.error ?? 'No pudimos unirte a la sala. Inténtalo de nuevo.')
        return
      }

      // Push participant_id into URL → server re-renders to F5 state
      router.push(`/sala/${roomId}?participant=${json.data.id}`)
    } catch {
      setApiError('No pudimos unirte a la sala. Inténtalo de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-cream flex flex-col">
      <header className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center">
          <Link href="/"><Logo /></Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="bg-white rounded-2xl border border-gray-200 p-8 w-full max-w-md shadow-sm">

          {/* Room info */}
          <h1 className="font-display font-black text-navy text-2xl md:text-3xl leading-tight">
            {roomName}
          </h1>
          <p className="font-body text-gray-500 text-sm mt-1.5">
            Te invita:{' '}
            <span className="font-medium text-navy">{organizerName}</span>
          </p>

          {confirmedCount > 0 && (
            <p className="font-body text-gray-400 text-xs mt-1">
              {confirmedCount === 1
                ? '1 persona ya confirmó su disponibilidad'
                : `${confirmedCount} personas ya confirmaron su disponibilidad`}
            </p>
          )}

          <div className="mt-7">
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div>
                <label
                  htmlFor="name"
                  className="block font-display font-bold text-navy text-sm mb-1.5"
                >
                  ¿Cuál es tu nombre?
                </label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => { setName(e.target.value); setTouched(true) }}
                  onBlur={() => setTouched(true)}
                  placeholder="Tu nombre"
                  maxLength={40}
                  disabled={loading}
                  autoFocus
                  className={[
                    'w-full border-2 rounded-xl px-4 py-3 font-body text-sm outline-none transition-colors duration-150 disabled:opacity-50',
                    showError
                      ? 'border-red-400 focus:border-red-400'
                      : 'border-gray-200 focus:border-coral',
                  ].join(' ')}
                />
                {showError && (
                  <p className="font-body text-red-500 text-xs mt-1.5">{nameError}</p>
                )}
              </div>

              {apiError && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                  <p className="font-body text-red-600 text-sm">{apiError}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-coral hover:bg-coral-hover disabled:opacity-60 disabled:cursor-not-allowed text-white font-display font-bold rounded-xl px-6 py-3.5 text-base transition-colors duration-150 flex items-center justify-center gap-2"
              >
                {loading && <Spinner />}
                {loading ? 'Entrando...' : 'Entrar →'}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  )
}

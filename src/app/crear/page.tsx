'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Logo from '@/components/Logo'
import { getTodayLima } from '@/lib/utils'
import type { ApiResponse } from '@/types'

// ─── Types ────────────────────────────────────────────────────────────────────

type DatePreset = 'esta-semana' | 'proximas-2-semanas' | 'proximo-mes' | 'personalizado'

type Fields = {
  roomName: string
  organizerName: string
  preset: DatePreset
  customStart: string
  customEnd: string
}

type FieldErrors = {
  roomName?: string
  organizerName?: string
  customStart?: string
  customEnd?: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const DATE_PRESETS: { value: DatePreset; label: string }[] = [
  { value: 'esta-semana',        label: 'Esta semana'         },
  { value: 'proximas-2-semanas', label: 'Próximas 2 semanas'  },
  { value: 'proximo-mes',        label: 'Próximo mes'         },
  { value: 'personalizado',      label: 'Fechas personalizadas' },
]

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y, m - 1, d + days)
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

function endOfWeek(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  const day = date.getDay() // 0=Sun
  const daysUntilSunday = day === 0 ? 0 : 7 - day
  return addDays(dateStr, daysUntilSunday)
}

function computeDateRange(
  preset: DatePreset,
  customStart: string,
  customEnd: string,
): { start: string; end: string } {
  const today = getTodayLima()
  if (preset === 'esta-semana')        return { start: today, end: endOfWeek(today) }
  if (preset === 'proximas-2-semanas') return { start: today, end: addDays(today, 14) }
  if (preset === 'proximo-mes')        return { start: today, end: addDays(today, 30) }
  return { start: customStart, end: customEnd }
}

function validateFields(fields: Fields): FieldErrors {
  const errors: FieldErrors = {}

  if (fields.roomName.trim().length === 0) {
    errors.roomName = 'El nombre de la reunión es requerido.'
  } else if (fields.roomName.trim().length > 60) {
    errors.roomName = 'Máximo 60 caracteres.'
  }

  if (fields.organizerName.trim().length === 0) {
    errors.organizerName = 'Tu nombre es requerido.'
  } else if (fields.organizerName.trim().length < 2) {
    errors.organizerName = 'Mínimo 2 caracteres.'
  } else if (fields.organizerName.trim().length > 40) {
    errors.organizerName = 'Máximo 40 caracteres.'
  }

  if (fields.preset === 'personalizado') {
    if (!fields.customStart) {
      errors.customStart = 'Selecciona la fecha de inicio.'
    }
    if (!fields.customEnd) {
      errors.customEnd = 'Selecciona la fecha de fin.'
    }
    if (fields.customStart && fields.customEnd && fields.customStart > fields.customEnd) {
      errors.customEnd = 'La fecha de fin debe ser posterior al inicio.'
    }
  }

  return errors
}

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner() {
  return (
    <svg
      className="animate-spin h-4 w-4"
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12" cy="12" r="10"
        stroke="currentColor" strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function CrearPage() {
  const router = useRouter()
  const today = getTodayLima()

  const [fields, setFields] = useState<Fields>({
    roomName: '',
    organizerName: '',
    preset: 'proximas-2-semanas',
    customStart: today,
    customEnd: addDays(today, 14),
  })

  // track which fields have been touched to show inline errors only after interaction
  const [touched, setTouched] = useState<Partial<Record<keyof Fields, boolean>>>({})
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)

  const errors = validateFields(fields)
  const isValid = Object.keys(errors).length === 0

  function touch(field: keyof Fields) {
    setTouched(prev => ({ ...prev, [field]: true }))
  }

  function setField<K extends keyof Fields>(key: K, value: Fields[K]) {
    setFields(prev => ({ ...prev, [key]: value }))
    setTouched(prev => ({ ...prev, [key]: true }))
    setApiError(null)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    // mark all fields as touched to reveal any remaining errors
    setTouched({ roomName: true, organizerName: true, customStart: true, customEnd: true })
    if (!isValid) return

    const { start, end } = computeDateRange(fields.preset, fields.customStart, fields.customEnd)

    setLoading(true)
    setApiError(null)

    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fields.roomName.trim(),
          organizer_name: fields.organizerName.trim(),
          date_range_start: start,
          date_range_end: end,
        }),
      })

      const json = (await res.json()) as ApiResponse<{ id: string; admin_key: string }>

      if (!res.ok || json.error || !json.data) {
        setApiError(json.error ?? 'No pudimos crear la sala. Inténtalo de nuevo.')
        return
      }

      router.push(`/sala/${json.data.id}/admin?key=${json.data.admin_key}`)
    } catch {
      setApiError('No pudimos crear la sala. Inténtalo de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-cream flex flex-col">

      {/* Minimal header — no distractions */}
      <header className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center">
          <Link href="/">
            <Logo />
          </Link>
        </div>
      </header>

      {/* Form */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="bg-white rounded-2xl border border-gray-200 p-8 w-full max-w-md shadow-sm">

          <h1 className="font-display font-black text-navy text-2xl mb-1">
            Crea tu sala
          </h1>
          <p className="font-body text-gray-500 text-sm mb-7">
            En menos de 30 segundos, sin registro.
          </p>

          <form onSubmit={handleSubmit} noValidate className="space-y-6">

            {/* ── Field 1: Room name ─────────────────────────────────── */}
            <div>
              <label className="block font-display font-bold text-navy text-sm mb-1.5">
                ¿Cómo se llama la reunión?
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={fields.roomName}
                  onChange={e => setField('roomName', e.target.value)}
                  onBlur={() => touch('roomName')}
                  placeholder="Ej. Cena del viernes, Cumple de Matías"
                  maxLength={60}
                  disabled={loading}
                  className={`w-full border-2 rounded-xl px-4 py-3 font-body text-sm outline-none transition-colors duration-150 pr-12
                    ${touched.roomName && errors.roomName
                      ? 'border-red-400 focus:border-red-400'
                      : 'border-gray-200 focus:border-coral'
                    }
                    disabled:opacity-50`}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 font-body text-xs text-gray-400 pointer-events-none">
                  {fields.roomName.length}/60
                </span>
              </div>
              {touched.roomName && errors.roomName && (
                <p className="font-body text-red-500 text-xs mt-1.5">{errors.roomName}</p>
              )}
            </div>

            {/* ── Field 2: Organizer name ────────────────────────────── */}
            <div>
              <label className="block font-display font-bold text-navy text-sm mb-1.5">
                Tu nombre
              </label>
              <input
                type="text"
                value={fields.organizerName}
                onChange={e => setField('organizerName', e.target.value)}
                onBlur={() => touch('organizerName')}
                placeholder="¿Cómo te llaman?"
                maxLength={40}
                disabled={loading}
                className={`w-full border-2 rounded-xl px-4 py-3 font-body text-sm outline-none transition-colors duration-150
                  ${touched.organizerName && errors.organizerName
                    ? 'border-red-400 focus:border-red-400'
                    : 'border-gray-200 focus:border-coral'
                  }
                  disabled:opacity-50`}
              />
              {touched.organizerName && errors.organizerName && (
                <p className="font-body text-red-500 text-xs mt-1.5">{errors.organizerName}</p>
              )}
            </div>

            {/* ── Field 3: Date range ────────────────────────────────── */}
            <div>
              <label className="block font-display font-bold text-navy text-sm mb-1.5">
                ¿En qué fechas buscar?
              </label>
              <div className="grid grid-cols-2 gap-2">
                {DATE_PRESETS.map(p => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => setField('preset', p.value)}
                    disabled={loading}
                    className={`text-left px-3 py-2.5 rounded-xl border-2 font-body text-sm transition-all duration-150
                      ${fields.preset === p.value
                        ? 'border-coral bg-coral/5 text-coral font-semibold'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300'
                      }
                      disabled:opacity-50`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Custom date picker */}
              {fields.preset === 'personalizado' && (
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-body text-xs text-gray-500 mb-1">Desde</label>
                    <input
                      type="date"
                      value={fields.customStart}
                      min={today}
                      onChange={e => setField('customStart', e.target.value)}
                      onBlur={() => touch('customStart')}
                      disabled={loading}
                      className={`w-full border-2 rounded-xl px-3 py-2.5 font-body text-sm outline-none transition-colors duration-150
                        ${touched.customStart && errors.customStart
                          ? 'border-red-400'
                          : 'border-gray-200 focus:border-coral'
                        }
                        disabled:opacity-50`}
                    />
                    {touched.customStart && errors.customStart && (
                      <p className="font-body text-red-500 text-xs mt-1">{errors.customStart}</p>
                    )}
                  </div>
                  <div>
                    <label className="block font-body text-xs text-gray-500 mb-1">Hasta</label>
                    <input
                      type="date"
                      value={fields.customEnd}
                      min={fields.customStart || today}
                      onChange={e => setField('customEnd', e.target.value)}
                      onBlur={() => touch('customEnd')}
                      disabled={loading}
                      className={`w-full border-2 rounded-xl px-3 py-2.5 font-body text-sm outline-none transition-colors duration-150
                        ${touched.customEnd && errors.customEnd
                          ? 'border-red-400'
                          : 'border-gray-200 focus:border-coral'
                        }
                        disabled:opacity-50`}
                    />
                    {touched.customEnd && errors.customEnd && (
                      <p className="font-body text-red-500 text-xs mt-1">{errors.customEnd}</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* ── API error ──────────────────────────────────────────── */}
            {apiError && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                <p className="font-body text-red-600 text-sm">{apiError}</p>
              </div>
            )}

            {/* ── Submit ─────────────────────────────────────────────── */}
            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-coral hover:bg-coral-hover disabled:opacity-60 disabled:cursor-not-allowed text-white font-display font-bold rounded-xl px-6 py-3.5 text-base transition-colors duration-150 flex items-center justify-center gap-2"
              >
                {loading && <Spinner />}
                {loading ? 'Creando sala...' : 'Crear sala →'}
              </button>
              <p className="font-body text-gray-400 text-xs text-center mt-3">
                Sin registro requerido
              </p>
            </div>

          </form>
        </div>
      </main>
    </div>
  )
}

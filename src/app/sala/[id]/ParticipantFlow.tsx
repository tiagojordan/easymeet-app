'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js'
import { createBrowserClient } from '@/lib/supabase-browser'
import { formatDateDisplay, formatTimeDisplay } from '@/lib/utils'
import Logo from '@/components/Logo'
import type { TimeSlot, ApiResponse, Participant } from '@/types'

// ─── Types ────────────────────────────────────────────────────────────────────

type InputType = 'text' | 'photo' | 'voice' | 'calendar'
type Stage = 'f5' | 'analyzing' | 'confirming' | 'saving' | 'f7'
type ParticipantRow = Pick<Participant, 'id' | 'name' | 'status'>

type FlowData = {
  extractedSlots: TimeSlot[]
  inputType: InputType
  rawInput: string | null
}

type Props = {
  participantId: string
  participantName: string
  roomId: string
  roomName: string
  dateRangeStart: string
  dateRangeEnd: string
  initialStatus: 'pending' | 'confirmed'
  initialCalendarSlots?: TimeSlot[]
  calendarError?: string
  adminReturnKey?: string
}

// ─── Shared ───────────────────────────────────────────────────────────────────

function Spinner({ className = 'w-4 h-4' }: { className?: string }) {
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

// ─── Text Input Tab ───────────────────────────────────────────────────────────

const TEXT_PLACEHOLDERS = [
  'Puedo el jueves de tarde y el viernes todo el día...',
  'El viernes todo el día pero el sábado no puedo por la mañana...',
  'Cualquier día excepto el lunes, prefiero las tardes...',
]

function TextInput({
  onAnalyze,
  loading,
}: {
  onAnalyze: (content: string) => void
  loading: boolean
}) {
  const [text, setText] = useState('')
  const [phIdx, setPhIdx] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setPhIdx(i => (i + 1) % TEXT_PLACEHOLDERS.length), 3000)
    return () => clearInterval(id)
  }, [])

  const canSubmit = text.trim().length >= 10

  return (
    <div className="space-y-3">
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder={TEXT_PLACEHOLDERS[phIdx]}
        rows={5}
        disabled={loading}
        className="w-full border-2 border-gray-200 focus:border-coral rounded-xl px-4 py-3 font-body text-sm outline-none transition-colors duration-150 resize-none disabled:opacity-50 placeholder:text-gray-300"
      />
      {text.trim().length > 0 && text.trim().length < 10 && (
        <p className="font-body text-xs text-gray-400">
          Mínimo 10 caracteres ({text.trim().length}/10)
        </p>
      )}
      <button
        onClick={() => onAnalyze(text.trim())}
        disabled={!canSubmit || loading}
        className="w-full bg-coral hover:bg-coral-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-display font-bold rounded-xl px-6 py-3.5 text-base transition-colors duration-150 flex items-center justify-center gap-2"
      >
        {loading ? <><Spinner /> Analizando...</> : 'Analizar →'}
      </button>
    </div>
  )
}

// ─── Photo Input Tab ──────────────────────────────────────────────────────────

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
const PHOTO_MAX_BYTES = 10 * 1024 * 1024

function PhotoInput({
  onAnalyze,
  loading,
}: {
  onAnalyze: (content: string) => void
  loading: boolean
}) {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  function processFile(f: File) {
    setPhotoError(null)
    if (!PHOTO_TYPES.includes(f.type)) {
      setPhotoError('Solo se aceptan imágenes (JPG, PNG, WEBP, HEIC).')
      return
    }
    if (f.size > PHOTO_MAX_BYTES) {
      setPhotoError('La imagen no puede superar 10 MB.')
      return
    }
    setFile(f)
    const reader = new FileReader()
    reader.onload = () => setPreview(reader.result as string)
    reader.readAsDataURL(f)
  }

  const formatMB = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`

  if (preview && file) {
    return (
      <div className="space-y-4">
        <div className="border-2 border-gray-200 rounded-xl p-4 flex gap-3 items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Vista previa" className="w-16 h-16 object-cover rounded-lg flex-shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-body text-sm font-medium text-navy truncate">{file.name}</p>
            <p className="font-body text-xs text-gray-400 mt-0.5">{formatMB(file.size)}</p>
            <button
              onClick={() => { setFile(null); setPreview(null) }}
              className="font-body text-xs text-coral hover:underline mt-1"
            >
              Cambiar foto
            </button>
          </div>
        </div>
        <button
          onClick={() => preview && onAnalyze(preview)}
          disabled={loading}
          className="w-full bg-coral hover:bg-coral-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-display font-bold rounded-xl px-6 py-3.5 text-base transition-colors duration-150 flex items-center justify-center gap-2"
        >
          {loading ? <><Spinner /> Analizando...</> : 'Analizar foto →'}
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => {
          e.preventDefault()
          setDragging(false)
          const f = e.dataTransfer.files[0]
          if (f) processFile(f)
        }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={e => e.key === 'Enter' && inputRef.current?.click()}
        className={[
          'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors duration-150',
          dragging ? 'border-coral bg-coral/5' : 'border-gray-200 hover:border-coral/50',
        ].join(' ')}
      >
        <p className="text-4xl mb-3">📷</p>
        <p className="font-display font-bold text-navy text-sm">Arrastra tu horario aquí</p>
        <p className="font-body text-gray-400 text-xs mt-1">o toca para subir</p>
        <p className="font-body text-gray-300 text-xs mt-2">JPG, PNG, WEBP, HEIC · máx. 10 MB</p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        onChange={e => { const f = e.target.files?.[0]; if (f) processFile(f) }}
        className="hidden"
      />
      {photoError && <p className="font-body text-red-500 text-xs">{photoError}</p>}
    </div>
  )
}

// ─── Voice Input Tab ──────────────────────────────────────────────────────────

function VoiceInput({
  onAnalyze,
  loading,
}: {
  onAnalyze: (content: string) => void
  loading: boolean
}) {
  const [recState, setRecState] = useState<'idle' | 'recording' | 'done'>('idle')
  const [elapsed, setElapsed] = useState(0)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [audioDataUrl, setAudioDataUrl] = useState<string | null>(null)
  const [voiceError, setVoiceError] = useState<string | null>(null)

  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const autoStopRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  function clearTimers() {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null }
    if (autoStopRef.current) { clearTimeout(autoStopRef.current); autoStopRef.current = null }
  }

  function stopRecording() {
    clearTimers()
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.stop()
      recorderRef.current.stream.getTracks().forEach(t => t.stop())
    }
    setRecState('done')
  }

  async function startRecording() {
    setVoiceError(null)
    setAudioUrl(null)
    setAudioDataUrl(null)
    setElapsed(0)
    chunksRef.current = []

    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceError('Tu navegador no soporta grabación. Usa Chrome, Firefox o Safari.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4'
      const recorder = new MediaRecorder(stream, { mimeType })

      recorder.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data) }
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType })
        setAudioUrl(URL.createObjectURL(blob))
        const fr = new FileReader()
        fr.onload = () => setAudioDataUrl(fr.result as string)
        fr.readAsDataURL(blob)
      }

      recorder.start()
      recorderRef.current = recorder
      setRecState('recording')

      timerRef.current = setInterval(() => {
        setElapsed(s => {
          if (s >= 59) { stopRecording(); return 60 }
          return s + 1
        })
      }, 1000)

      autoStopRef.current = setTimeout(stopRecording, 60_000)
    } catch {
      setVoiceError('No pudimos acceder al micrófono. Verifica los permisos en tu navegador.')
    }
  }

  useEffect(() => () => {
    clearTimers()
    if (audioUrl) URL.revokeObjectURL(audioUrl)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

  if (recState === 'idle') {
    return (
      <div className="flex flex-col items-center gap-5 py-4">
        <button
          onClick={startRecording}
          className="w-20 h-20 rounded-full bg-coral hover:bg-coral-hover text-3xl flex items-center justify-center shadow-lg shadow-coral/30 transition-all duration-150 active:scale-95"
          aria-label="Iniciar grabación"
        >
          🎙
        </button>
        <p className="font-body text-gray-500 text-sm text-center">
          Toca para grabar · máximo 60 segundos
        </p>
        {voiceError && (
          <p className="font-body text-red-500 text-xs text-center">{voiceError}</p>
        )}
      </div>
    )
  }

  if (recState === 'recording') {
    return (
      <div className="flex flex-col items-center gap-5 py-4">
        <div className="relative">
          <div className="absolute inset-0 rounded-full bg-coral animate-ping opacity-25" />
          <button
            onClick={stopRecording}
            className="relative w-20 h-20 rounded-full bg-coral text-3xl flex items-center justify-center shadow-lg"
            aria-label="Detener grabación"
          >
            ⏹
          </button>
        </div>

        {/* Waveform bars */}
        <div className="flex items-center gap-0.5 h-8" aria-hidden="true">
          {Array.from({ length: 18 }).map((_, i) => (
            <div
              key={i}
              className="w-1 bg-coral rounded-full"
              style={{
                animation: `waveform ${0.4 + (i % 5) * 0.12}s ease-in-out infinite alternate`,
                animationDelay: `${i * 0.06}s`,
                minHeight: '4px',
              }}
            />
          ))}
        </div>

        <div className="text-center">
          <p className="font-display font-bold text-coral text-2xl tabular-nums">{fmtTime(elapsed)}</p>
          <p className="font-body text-gray-400 text-xs mt-0.5">
            Grabando... toca ⏹ para detener
          </p>
        </div>
      </div>
    )
  }

  // done
  return (
    <div className="space-y-4">
      <div className="bg-gray-50 rounded-xl p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-navy flex items-center justify-center flex-shrink-0 text-base">
          🎙
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-body text-sm font-medium text-navy">Audio grabado</p>
          <p className="font-body text-xs text-gray-400">{fmtTime(elapsed)}</p>
        </div>
        {audioUrl && (
          <audio src={audioUrl} controls className="h-8 max-w-[140px]" />
        )}
      </div>

      <button
        onClick={() => { setRecState('idle'); setElapsed(0); setAudioUrl(null); setAudioDataUrl(null) }}
        className="font-body text-sm text-coral hover:underline w-full text-center"
      >
        ↺ Volver a grabar
      </button>

      <button
        onClick={() => { if (audioDataUrl) onAnalyze(audioDataUrl) }}
        disabled={!audioDataUrl || loading}
        className="w-full bg-coral hover:bg-coral-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-display font-bold rounded-xl px-6 py-3.5 text-base transition-colors duration-150 flex items-center justify-center gap-2"
      >
        {loading ? <><Spinner /> Analizando...</> : 'Analizar audio →'}
      </button>
    </div>
  )
}

// ─── Calendar Input Tab ───────────────────────────────────────────────────────

function CalendarInput({
  roomId,
  participantId,
  calendarError,
}: {
  roomId: string
  participantId: string
  calendarError?: string
}) {
  return (
    <div className="space-y-5">
      <div className="bg-blue-50 rounded-xl p-4">
        <p className="font-body text-blue-800 text-sm leading-relaxed">
          Conecta tu Google Calendar y EasyMeet detectará automáticamente cuándo estás libre. No guardamos acceso permanente a tu cuenta.
        </p>
      </div>

      {calendarError === 'denied' && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <p className="font-body text-amber-700 text-sm">
            Permiso denegado. Puedes usar texto, foto o voz en su lugar.
          </p>
        </div>
      )}

      <a
        href={`/api/calendar/auth?room_id=${roomId}&participant_id=${participantId}`}
        className="flex items-center justify-center gap-3 w-full border-2 border-gray-200 hover:border-coral bg-white rounded-xl px-6 py-3.5 font-display font-bold text-navy text-base transition-colors duration-150"
      >
        {/* Google logo */}
        <svg viewBox="0 0 24 24" className="w-5 h-5 flex-shrink-0" aria-hidden="true">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
        Conectar Google Calendar
      </a>
    </div>
  )
}

// ─── F5 View (4 tabs) ─────────────────────────────────────────────────────────

const TABS: { key: InputType; label: string }[] = [
  { key: 'text',     label: '✏️ Texto'       },
  { key: 'photo',    label: '📷 Foto'        },
  { key: 'voice',    label: '🎙 Voz'         },
  { key: 'calendar', label: '📅 Calendario'  },
]

function F5View({
  activeTab,
  onTabChange,
  onAnalyze,
  analyzing,
  geminiError,
  clarificationQuestion,
  onDismissError,
  roomId,
  participantId,
  calendarError,
}: {
  activeTab: InputType
  onTabChange: (t: InputType) => void
  onAnalyze: (type: InputType, content: string) => void
  analyzing: boolean
  geminiError: string | null
  clarificationQuestion: string | null
  onDismissError: () => void
  roomId: string
  participantId: string
  calendarError?: string
}) {
  return (
    <div className="space-y-5">
      {/* Tab bar */}
      <div className="flex border-2 border-gray-100 rounded-xl p-1 gap-1">
        {TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => { onTabChange(tab.key); onDismissError() }}
            className={[
              'flex-1 text-xs font-display font-bold py-2 rounded-lg transition-all duration-200',
              activeTab === tab.key
                ? 'bg-coral text-white shadow-sm'
                : 'text-gray-500 hover:text-navy',
            ].join(' ')}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* invalid_input or API error — content unrelated to scheduling */}
      {geminiError && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <p className="font-body text-red-600 text-sm">{geminiError}</p>
        </div>
      )}

      {/* needs_clarification — message is about scheduling but too vague */}
      {!geminiError && clarificationQuestion && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 space-y-1">
          <p className="font-body text-amber-700 text-sm font-semibold">Necesitamos un poco más de detalle</p>
          <p className="font-body text-amber-700 text-sm">{clarificationQuestion}</p>
        </div>
      )}

      {/* Active tab content */}
      <div className="transition-all duration-200">
        {activeTab === 'text' && (
          <TextInput
            onAnalyze={content => onAnalyze('text', content)}
            loading={analyzing}
          />
        )}
        {activeTab === 'photo' && (
          <PhotoInput
            onAnalyze={content => onAnalyze('photo', content)}
            loading={analyzing}
          />
        )}
        {activeTab === 'voice' && (
          <VoiceInput
            onAnalyze={content => onAnalyze('voice', content)}
            loading={analyzing}
          />
        )}
        {activeTab === 'calendar' && (
          <CalendarInput
            roomId={roomId}
            participantId={participantId}
            calendarError={calendarError}
          />
        )}
      </div>
    </div>
  )
}

// ─── F6 Slot Row ──────────────────────────────────────────────────────────────

function SlotRow({
  slot,
  editable,
  onChange,
}: {
  slot: TimeSlot
  editable: boolean
  onChange?: (updated: TimeSlot) => void
}) {
  return (
    <div className="flex items-start gap-3 py-3 border-b border-gray-50 last:border-0">
      {editable ? (
        <button
          onClick={() => onChange?.({ ...slot, available: !slot.available })}
          className={[
            'mt-0.5 flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-colors duration-150',
            slot.available
              ? 'bg-green-100 border-green-400 text-green-600'
              : 'bg-red-50 border-red-300 text-red-500',
          ].join(' ')}
          aria-label={slot.available ? 'Marcar no disponible' : 'Marcar disponible'}
        >
          {slot.available ? '✓' : '✗'}
        </button>
      ) : (
        <span
          className={[
            'mt-0.5 flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold',
            slot.available ? 'bg-green-100 text-green-600' : 'bg-red-50 text-red-500',
          ].join(' ')}
        >
          {slot.available ? '✓' : '✗'}
        </span>
      )}

      <div className="flex-1 min-w-0">
        <p className={`font-body text-sm font-medium capitalize ${slot.available ? 'text-navy' : 'text-gray-400 line-through'}`}>
          {formatDateDisplay(slot.date)}
        </p>
        {editable ? (
          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
            <input
              type="time"
              value={slot.start_time}
              onChange={e => onChange?.({ ...slot, start_time: e.target.value })}
              className="border border-gray-200 rounded-lg px-2 py-1 text-xs font-body text-navy outline-none focus:border-coral"
            />
            <span className="text-gray-300 text-xs">–</span>
            <input
              type="time"
              value={slot.end_time}
              onChange={e => onChange?.({ ...slot, end_time: e.target.value })}
              className="border border-gray-200 rounded-lg px-2 py-1 text-xs font-body text-navy outline-none focus:border-coral"
            />
          </div>
        ) : (
          <p className="font-body text-xs text-gray-400 mt-0.5">
            {formatTimeDisplay(slot.start_time)} – {formatTimeDisplay(slot.end_time)}
          </p>
        )}
      </div>
    </div>
  )
}

// ─── F6 View ──────────────────────────────────────────────────────────────────

function F6View({
  extractedSlots,
  onConfirm,
  onRetry,
  saving,
  apiError,
}: {
  extractedSlots: TimeSlot[]
  onConfirm: (slots: TimeSlot[]) => void
  onRetry: () => void
  saving: boolean
  apiError: string | null
}) {
  const [editing, setEditing] = useState(false)
  const [editableSlots, setEditableSlots] = useState<TimeSlot[]>(extractedSlots)

  function updateSlot(index: number, updated: TimeSlot) {
    setEditableSlots(prev => prev.map((s, i) => (i === index ? updated : s)))
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-navy text-base">
          {editing ? 'Edita tu disponibilidad' : 'Esto es lo que entendí:'}
        </h2>
        {!editing && (
          <button
            onClick={() => { setEditableSlots([...extractedSlots]); setEditing(true) }}
            className="border-2 border-coral text-coral font-display font-bold rounded-xl px-3 py-1.5 text-xs transition-colors duration-150 hover:bg-coral hover:text-white"
          >
            Editar
          </button>
        )}
      </div>

      {/* Slot list */}
      <div className="bg-gray-50 rounded-xl px-4 max-h-64 overflow-y-auto">
        {(editing ? editableSlots : extractedSlots).map((slot, i) => (
          <SlotRow
            key={i}
            slot={slot}
            editable={editing}
            onChange={updated => updateSlot(i, updated)}
          />
        ))}
      </div>

      {apiError && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <p className="font-body text-red-600 text-sm">{apiError}</p>
        </div>
      )}

      {editing ? (
        <div className="flex flex-col gap-3">
          <button
            onClick={() => onConfirm(editableSlots)}
            disabled={saving}
            className="w-full bg-coral hover:bg-coral-hover disabled:opacity-50 text-white font-display font-bold rounded-xl px-6 py-3.5 text-base transition-colors duration-150 flex items-center justify-center gap-2"
          >
            {saving ? <><Spinner /> Guardando...</> : 'Guardar cambios'}
          </button>
          <button
            onClick={() => setEditing(false)}
            className="font-body text-sm text-gray-500 hover:text-navy text-center"
          >
            ← Volver
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <button
            onClick={() => onConfirm(extractedSlots)}
            disabled={saving}
            className="w-full bg-coral hover:bg-coral-hover disabled:opacity-50 text-white font-display font-bold rounded-xl px-6 py-3.5 text-base transition-colors duration-150 flex items-center justify-center gap-2"
          >
            {saving ? <><Spinner /> Guardando...</> : 'Sí, está correcto ✓'}
          </button>
          <button
            onClick={onRetry}
            className="font-body text-sm text-coral hover:underline text-center"
          >
            ← Intentar de nuevo
          </button>
        </div>
      )}
    </div>
  )
}

// ─── F7 View ──────────────────────────────────────────────────────────────────

function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('')
}

function F7View({
  participantName,
  roomId,
  adminReturnUrl,
  onUpdateAvailability,
}: {
  participantName: string
  roomId: string
  adminReturnUrl?: string
  onUpdateAvailability: () => void
}) {
  const [participants, setParticipants] = useState<ParticipantRow[]>([])
  // Fall back to localStorage so the organizer keeps the back button even without admin_key in the URL
  const [resolvedAdminUrl, setResolvedAdminUrl] = useState<string | undefined>(adminReturnUrl)

  useEffect(() => {
    if (!adminReturnUrl) {
      const stored = localStorage.getItem(`easymeet_admin_${roomId}`)
      if (stored) setResolvedAdminUrl(`/sala/${roomId}/admin?key=${stored}`)
    }
  }, [roomId, adminReturnUrl])

  useEffect(() => {
    const db = createBrowserClient()

    // Initial fetch
    db.from('participants')
      .select('id, name, status')
      .eq('room_id', roomId)
      .then(({ data }) => { if (data) setParticipants(data as ParticipantRow[]) })

    // Realtime subscription
    const channel = db
      .channel(`f7-${roomId}-participants`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'participants', filter: `room_id=eq.${roomId}` },
        (payload: RealtimePostgresChangesPayload<ParticipantRow>) => {
          setParticipants(prev => {
            if (payload.eventType === 'INSERT') {
              const p = payload.new as ParticipantRow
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

    return () => { db.removeChannel(channel) }
  }, [roomId])

  const confirmed = participants.filter(p => p.status === 'confirmed').length
  const total = participants.length

  return (
    <div className="space-y-6">
      {/* Success header */}
      <div className="text-center">
        <p className="text-4xl mb-2">✅</p>
        <h2 className="font-display font-black text-navy text-2xl">
          ¡Listo, {participantName}!
        </h2>
        <p className="font-body text-gray-500 text-sm mt-1">
          Tu disponibilidad quedó guardada.
        </p>
      </div>

      {/* Participant progress */}
      {total > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="font-display font-bold text-navy text-sm">
              {confirmed === total ? '¡Todos listos! 🎉' : `${confirmed} de ${total} confirmaron`}
            </p>
            <span className="font-body text-xs text-gray-400 tabular-nums">{confirmed}/{total}</span>
          </div>
          <div className="bg-gray-100 rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-coral h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${total > 0 ? (confirmed / total) * 100 : 0}%` }}
            />
          </div>
          <ul className="space-y-2 pt-1">
            {participants.map(p => (
              <li key={p.id} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-navy flex items-center justify-center text-white font-display font-bold text-xs flex-shrink-0 select-none">
                  {getInitials(p.name)}
                </div>
                <span className="font-body text-sm text-navy flex-1 truncate">{p.name}</span>
                <div
                  className={`w-2 h-2 rounded-full flex-shrink-0 ${p.status === 'confirmed' ? 'bg-green-500' : 'bg-amber-400'}`}
                />
              </li>
            ))}
          </ul>
        </div>
      )}

      {resolvedAdminUrl ? (
        <div className="space-y-3">
          <Link
            href={resolvedAdminUrl}
            className="flex items-center justify-center w-full bg-navy hover:bg-navy-light text-white font-display font-bold rounded-xl px-6 py-3 text-sm transition-colors duration-150"
          >
            ← Volver al dashboard
          </Link>
          <button
            onClick={onUpdateAvailability}
            className="font-body text-xs text-gray-400 hover:text-coral transition-colors duration-150 w-full text-center"
          >
            ¿Quieres actualizar tu disponibilidad?
          </button>
        </div>
      ) : (
        <button
          onClick={onUpdateAvailability}
          className="font-body text-xs text-gray-400 hover:text-coral transition-colors duration-150 w-full text-center"
        >
          ¿Quieres actualizar tu disponibilidad?
        </button>
      )}
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ParticipantFlow({
  participantId,
  participantName,
  roomId,
  roomName,
  dateRangeStart,
  dateRangeEnd,
  initialStatus,
  initialCalendarSlots,
  calendarError,
  adminReturnKey,
}: Props) {
  const adminReturnUrl = adminReturnKey
    ? `/sala/${roomId}/admin?key=${adminReturnKey}`
    : undefined
  const initialStage: Stage = (() => {
    if (initialStatus === 'confirmed') return 'f7'
    if (initialCalendarSlots) return 'confirming'
    return 'f5'
  })()

  const [stage, setStage] = useState<Stage>(initialStage)
  const [activeTab, setActiveTab] = useState<InputType>('text')
  const [flowData, setFlowData] = useState<FlowData | null>(
    initialCalendarSlots
      ? { extractedSlots: initialCalendarSlots, inputType: 'calendar', rawInput: null }
      : null,
  )
  const [geminiError, setGeminiError] = useState<string | null>(null)
  const [clarificationQuestion, setClarificationQuestion] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)

  async function handleAnalyze(inputType: InputType, content: string) {
    setGeminiError(null)
    setClarificationQuestion(null)
    setStage('analyzing')

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input_type: inputType,
          content,
          date_range_start: dateRangeStart,
          date_range_end: dateRangeEnd,
          participant_name: participantName,
        }),
      })

      const json = (await res.json()) as ApiResponse<{
        extracted_slots: TimeSlot[]
        raw_transcript: string | null
        invalid_input?: true
        invalid_reason?: string
        needs_clarification?: true
        clarification_question?: string
      }>

      if (!res.ok || json.error || !json.data) {
        setGeminiError(json.error ?? 'No pudimos analizar tu disponibilidad. Intenta de nuevo.')
        setStage('f5')
        setActiveTab('text')
        return
      }

      // Content has no scheduling info (photo of a dog, insult, recipe, etc.)
      if (json.data.invalid_input) {
        setGeminiError(json.data.invalid_reason ?? 'El contenido no parece tener información de disponibilidad.')
        setStage('f5')
        return
      }

      // Message is about scheduling but too vague to extract reliable slots
      if (json.data.needs_clarification) {
        setClarificationQuestion(json.data.clarification_question ?? '¿Puedes ser más específico sobre cuándo puedes?')
        setStage('f5')
        return
      }

      const rawInput =
        inputType === 'text'  ? content :
        inputType === 'voice' ? json.data.raw_transcript :
        null

      setFlowData({ extractedSlots: json.data.extracted_slots, inputType, rawInput })
      setStage('confirming')
    } catch {
      setGeminiError('No pudimos analizar tu disponibilidad. Intenta de nuevo.')
      setStage('f5')
      setActiveTab('text')
    }
  }

  async function handleConfirm(slotsToSave: TimeSlot[]) {
    if (!flowData) return
    setSaveError(null)
    setStage('saving')

    try {
      const res = await fetch('/api/availability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participant_id: participantId,
          room_id: roomId,
          input_type: flowData.inputType,
          raw_input: flowData.rawInput,
          extracted_slots: slotsToSave,
        }),
      })

      const json = (await res.json()) as ApiResponse<{ id: string }>

      if (!res.ok || json.error) {
        setSaveError(json.error ?? 'Error al guardar. Inténtalo de nuevo.')
        setStage('confirming')
        return
      }

      setStage('f7')
    } catch {
      setSaveError('Error al guardar. Inténtalo de nuevo.')
      setStage('confirming')
    }
  }

  function handleRetry() {
    setStage('f5')
    setFlowData(null)
    setGeminiError(null)
    setSaveError(null)
  }

  function handleUpdateAvailability() {
    setActiveTab(flowData?.inputType ?? 'text')
    setFlowData(null)
    setGeminiError(null)
    setClarificationQuestion(null)
    setSaveError(null)
    setStage('f5')
  }

  return (
    <div className="min-h-screen bg-cream flex flex-col">
      <header className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center">
          <Link href="/"><Logo /></Link>
        </div>
      </header>

      <main className="flex-1 flex items-start justify-center px-4 py-8">
        <div className="w-full max-w-lg space-y-4">

          {/* Greeting — visible in F5 and F6 */}
          {stage !== 'f7' && (
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <h1 className="font-display font-black text-navy text-2xl mb-1">
                Hola, {participantName} 👋
              </h1>
              <p className="font-body text-gray-600 text-sm">
                ¿Cuándo puedes para{' '}
                <span className="font-medium text-navy">{roomName}</span>?
              </p>
              <p className="font-body text-gray-400 text-xs mt-0.5 capitalize">
                Buscamos horarios del{' '}
                <span className="font-medium">{formatDateDisplay(dateRangeStart)}</span>
                {' '}al{' '}
                <span className="font-medium">{formatDateDisplay(dateRangeEnd)}</span>
              </p>
            </div>
          )}

          {/* Main content card */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">

            {/* F5 — availability input tabs */}
            {stage === 'f5' && (
              <F5View
                activeTab={activeTab}
                onTabChange={setActiveTab}
                onAnalyze={handleAnalyze}
                analyzing={false}
                geminiError={geminiError}
                clarificationQuestion={clarificationQuestion}
                onDismissError={() => { setGeminiError(null); setClarificationQuestion(null) }}
                roomId={roomId}
                participantId={participantId}
                calendarError={calendarError}
              />
            )}

            {/* Analyzing — Gemini loading */}
            {stage === 'analyzing' && (
              <div className="flex flex-col items-center gap-4 py-10">
                <Spinner className="w-8 h-8 text-coral" />
                <p className="font-body text-gray-600 text-sm text-center">
                  La IA está leyendo tu disponibilidad...
                </p>
              </div>
            )}

            {/* F6 — confirmation / edit */}
            {(stage === 'confirming' || stage === 'saving') && flowData && (
              <F6View
                extractedSlots={flowData.extractedSlots}
                onConfirm={handleConfirm}
                onRetry={handleRetry}
                saving={stage === 'saving'}
                apiError={saveError}
              />
            )}

            {/* F7 — success */}
            {stage === 'f7' && (
              <F7View
                participantName={participantName}
                roomId={roomId}
                adminReturnUrl={adminReturnUrl}
                onUpdateAvailability={handleUpdateAvailability}
              />
            )}

          </div>
        </div>
      </main>
    </div>
  )
}

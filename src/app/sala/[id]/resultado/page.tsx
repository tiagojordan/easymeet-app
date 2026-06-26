// F8 — Results page (organizer confirms the final slot)
import { redirect } from 'next/navigation'
import Link from 'next/link'
import Logo from '@/components/Logo'
import { createSupabaseServerClient } from '@/lib/supabase'
import ResultsClient from './ResultsClient'
import type { TimeSlot } from '@/types'

type Params = Promise<{ id: string }>
type SearchParams = Promise<{ key?: string }>

export default async function ResultadoPage({
  params,
  searchParams,
}: {
  params: Params
  searchParams: SearchParams
}) {
  const { id } = await params
  const { key } = await searchParams

  if (!key) redirect('/?error=acceso-denegado')

  const supabase = await createSupabaseServerClient()

  const { data: room, error } = await supabase
    .from('rooms')
    .select('id, name, admin_key, status, selected_slot')
    .eq('id', id)
    .single()

  if (error || !room) redirect('/')
  if ((room.admin_key as string) !== key) redirect('/?error=acceso-denegado')

  // If already completed, pass the saved slot so client can skip straight to the done screen
  const completedSlot =
    room.status === 'completed'
      ? ((room.selected_slot as TimeSlot | null) ?? null)
      : null

  return (
    <div className="min-h-screen bg-cream flex flex-col">
      <header className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/"><Logo /></Link>
          <Link
            href={`/sala/${id}/admin?key=${key}`}
            className="font-body text-sm text-gray-500 hover:text-navy transition-colors duration-150"
          >
            ← Panel
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-start justify-center px-4 py-8">
        <div className="w-full max-w-lg">
          <div className="mb-6">
            <h1 className="font-display font-black text-navy text-2xl">
              {completedSlot ? '¡Sala confirmada! 🎉' : 'Mejores horarios'}
            </h1>
            <p className="font-body text-gray-500 text-sm mt-0.5">
              {room.name as string}
            </p>
          </div>

          <ResultsClient
            roomId={id}
            roomName={room.name as string}
            adminKey={key}
            completedSlot={completedSlot}
          />
        </div>
      </main>
    </div>
  )
}

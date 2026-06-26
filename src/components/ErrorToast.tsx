'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'

const MESSAGES: Record<string, string> = {
  'acceso-denegado': 'Ese link de administrador no es válido.',
}

export default function ErrorToast() {
  const searchParams  = useSearchParams()
  const errorKey      = searchParams.get('error')
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    if (!errorKey) return
    const t = setTimeout(() => setVisible(false), 4000)
    return () => clearTimeout(t)
  }, [errorKey])

  if (!errorKey || !visible) return null

  const message = MESSAGES[errorKey] ?? 'Ocurrió un error inesperado.'

  return (
    <div
      role="alert"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-navy text-white font-body text-sm font-medium px-5 py-3 rounded-xl shadow-xl whitespace-nowrap transition-opacity duration-300"
    >
      ⚠️ {message}
    </div>
  )
}

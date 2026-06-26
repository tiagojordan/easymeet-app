// GET /api/calendar/auth — initiate Google OAuth flow
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams } = request.nextUrl
  const roomId = searchParams.get('room_id')
  const participantId = searchParams.get('participant_id')

  if (!roomId || !participantId) {
    return NextResponse.json(
      { data: null, error: 'room_id y participant_id son requeridos' },
      { status: 400 },
    )
  }

  if (!process.env.GOOGLE_CLIENT_ID) {
    console.error('[calendar/auth] GOOGLE_CLIENT_ID no está configurado en .env.local')
    return NextResponse.json(
      { data: null, error: 'Google Calendar no está configurado. Falta GOOGLE_CLIENT_ID en el servidor.' },
      { status: 500 },
    )
  }

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'
  const redirectUri = `${baseUrl}/api/calendar/callback`
  const state = Buffer.from(JSON.stringify({ room_id: roomId, participant_id: participantId })).toString('base64')

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    scope: 'https://www.googleapis.com/auth/calendar.readonly',
    response_type: 'code',
    state,
    access_type: 'online',
    prompt: 'consent',
  })

  const oauthUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  console.log('[calendar/auth] redirect_uri:', redirectUri)
  console.log('[calendar/auth] OAuth URL:', oauthUrl)

  return NextResponse.redirect(oauthUrl)
}

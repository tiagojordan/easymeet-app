# EasyMeet — CLAUDE.md
> Single source of truth for the AI coding agent. Read this entire file before writing any code. Never deviate from these specs without explicit instruction.

---

## What We're Building

EasyMeet eliminates the friction of coordinating group meetups. An organizer creates a room and shares a link. Each participant submits their availability in whatever format is natural — text, photo, voice, or Google Calendar. The AI extracts time blocks, compares them across the group, and delivers the top 3 common slots. Zero accounts required for anyone.

**The user's core problem**: coordinating a meetup via WhatsApp takes 18–25 messages over 1–3 days. EasyMeet does it in under 5 minutes.

---

## Tech Stack

| Layer | Tool | Version | Notes |
|-------|------|---------|-------|
| Framework | Next.js | 14 (App Router) | Full-stack, Vercel-native. Use Server Components by default. |
| Language | TypeScript | 5.x | Strict mode. No `any`. |
| Styling | Tailwind CSS | 3.x | Utility classes only. No inline styles. |
| Components | shadcn/ui | latest | Run `npx shadcn-ui@latest init` on setup. |
| Database | Supabase | latest | PostgreSQL + Realtime. Run SQL from SCHEMA.md to initialize. |
| AI | Google Gemini | gemini-1.5-flash | Text, vision, and audio. See SCHEMA.md for prompts. |
| Calendar | Google OAuth 2.0 | — | Scope: `calendar.readonly`. See SCHEMA.md for flow. |
| Deployment | Vercel | — | Zero-config. Connect GitHub repo. |

**Never substitute any tool from this list without explicit instruction.**

---

## Project Structure

```
easymeet/
├── CLAUDE.md                          ← you are here
├── .env.local                         ← never commit
├── .gitignore                         ← include .env.local
├── next.config.js
├── tailwind.config.js
├── tsconfig.json
├── docs/
│   ├── PRD.md                         ← all features + acceptance criteria
│   └── SCHEMA.md                      ← DB schema, API contracts, AI prompts
├── src/
│   ├── app/
│   │   ├── layout.tsx                 ← root layout, fonts, metadata
│   │   ├── page.tsx                   ← landing page (F1)
│   │   ├── crear/
│   │   │   └── page.tsx               ← create room (F2)
│   │   ├── sala/
│   │   │   └── [id]/
│   │   │       ├── page.tsx           ← participant view (F4, F5, F6, F7)
│   │   │       ├── admin/
│   │   │       │   └── page.tsx       ← organizer dashboard (F3)
│   │   │       └── resultado/
│   │   │           └── page.tsx       ← results (F8)
│   │   └── api/
│   │       ├── rooms/
│   │       │   ├── route.ts           ← POST /api/rooms
│   │       │   └── [id]/
│   │       │       └── route.ts       ← GET /api/rooms/[id]
│   │       ├── participants/
│   │       │   └── route.ts           ← POST /api/participants
│   │       ├── analyze/
│   │       │   └── route.ts           ← POST /api/analyze (Gemini)
│   │       ├── availability/
│   │       │   └── route.ts           ← POST /api/availability
│   │       ├── results/
│   │       │   └── [id]/
│   │       │       └── route.ts       ← POST /api/results/[id]
│   │       └── calendar/
│   │           ├── auth/
│   │           │   └── route.ts       ← GET /api/calendar/auth
│   │           ├── callback/
│   │           │   └── route.ts       ← GET /api/calendar/callback
│   │           └── slots/
│   │               └── route.ts       ← POST /api/calendar/slots
│   ├── components/
│   │   ├── ui/                        ← shadcn auto-generated, do not edit
│   │   ├── Logo.tsx
│   │   ├── FormatSelector.tsx         ← 4-tab selector (text/photo/voice/calendar)
│   │   ├── TextAvailability.tsx
│   │   ├── PhotoAvailability.tsx
│   │   ├── VoiceAvailability.tsx
│   │   ├── CalendarConnect.tsx
│   │   ├── ConfirmationCard.tsx       ← AI result confirmation UI
│   │   ├── ParticipantCard.tsx
│   │   └── ResultCard.tsx
│   ├── lib/
│   │   ├── supabase.ts                ← browser + server clients
│   │   ├── gemini.ts                  ← Gemini client + all prompt functions
│   │   ├── google-calendar.ts         ← OAuth helpers + free slot fetcher
│   │   ├── slot-calculator.ts         ← overlap algorithm
│   │   └── utils.ts                   ← cn(), formatDate(), generateAdminKey()
│   └── types/
│       └── index.ts                   ← all shared TypeScript types (see SCHEMA.md)
```

---

## Design System

### Brand Colors — add to `tailwind.config.js`
```js
theme: {
  extend: {
    colors: {
      coral:  { DEFAULT: '#E8614A', hover: '#D4503A' },
      peach:  { DEFAULT: '#F0967A' },
      navy:   { DEFAULT: '#2E3561', light: '#404A80' },
      mauve:  { DEFAULT: '#A06878' },
      cream:  { DEFAULT: '#FFF8F6' },
    },
    fontFamily: {
      display: ['Nunito', 'sans-serif'],
      body:    ['Inter', 'sans-serif'],
    },
  }
}
```

### Fonts — add to `src/app/layout.tsx`
```tsx
import { Nunito, Inter } from 'next/font/google'
const nunito = Nunito({ subsets: ['latin'], weight: ['700', '800', '900'] })
const inter  = Inter({ subsets: ['latin'], weight: ['300', '400', '500', '600'] })
```

### Spacing & Radius Rules
- Buttons and inputs: `rounded-xl` (12px)
- Cards and panels: `rounded-2xl` (16px)
- Page content max-width: `max-w-5xl mx-auto px-4`
- Mobile-first: all layouts must work at 375px minimum

### Component Patterns
```
Primary button:   bg-coral hover:bg-coral-hover text-white font-display font-bold rounded-xl px-6 py-3
Secondary button: bg-navy text-white font-display font-bold rounded-xl px-6 py-3
Outline button:   border-2 border-coral text-coral font-display font-bold rounded-xl px-6 py-3
Ghost button:     bg-gray-100 text-navy font-display font-bold rounded-xl px-6 py-3
Input field:      border-2 border-gray-200 focus:border-coral rounded-xl px-4 py-3 outline-none transition-colors
Card (light):     bg-white rounded-2xl border border-gray-200 p-6
Card (warm):      bg-cream rounded-2xl p-6
```

### Motion
- Tab transitions: `transition-all duration-200`
- Button hover: `transition-colors duration-150`
- Copy confirmation: show "¡Copiado!" for 2000ms then revert
- No heavy animations — subtle is better

---

## Environment Variables

```bash
# .env.local — never commit this file
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
GEMINI_API_KEY=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

To generate a secure random string for any secret: `openssl rand -base64 32`

---

## Development Rules

### Code
1. **TypeScript strict** — zero `any`, zero type assertions without a comment explaining why
2. **Server Components by default** — add `'use client'` only when the component uses hooks or browser APIs
3. **Consistent API response shape** — every API route returns `{ data: T | null, error: string | null }`
4. **No hardcoded strings** — all UI text in Spanish, all secrets in env vars
5. **Imports** — use `@/` path alias. No relative `../../` imports.

### UX
6. **Every async action needs a loading state** — button shows spinner, skeleton, or disabled state
7. **Every async action needs an error state** — display friendly Spanish error message, never raw errors
8. **Mobile-first** — build at 375px, then add responsive classes for larger screens
9. **All dates display in Lima timezone** — store UTC in DB, display as `America/Lima` (UTC-5)
10. **Real-time via Supabase, not polling** — use Supabase Realtime subscriptions for live updates

### Data & Privacy
11. **No localStorage** — use URL params or Supabase for state persistence
12. **Delete on room close** — when organizer confirms a slot, delete all `availabilities` rows for that room
13. **Room expiry** — rooms expire after 7 days (`expires_at` column). Expired rooms show a friendly message

### What NOT to Do
- Do not install libraries outside the approved stack without asking first
- Do not use `<table>` elements for layout
- Do not show raw API errors or stack traces to users
- Do not hardcode room IDs, participant IDs, or any data
- Do not skip loading/error states — ever
- Do not use gradients except in: hero section, primary CTA buttons, best-result card

---

## Key Business Logic

### Admin Key
- Generated on room creation: `crypto.randomUUID()`
- Stored in `rooms.admin_key`
- Passed as URL query param `?key=` for organizer pages
- Validated on every request to organizer routes — wrong key → 403

### Slot Overlap Algorithm (`src/lib/slot-calculator.ts`)
1. Fetch all `availabilities` where `confirmed_by_user = true` for the room
2. Get all participants with status `confirmed`
3. For every 30-minute block in the room's date range:
   - Check if ALL confirmed participants have an `available: true` slot covering it
4. Merge consecutive 30-min blocks into contiguous windows
5. Keep only windows ≥ 60 minutes
6. Rank: first by duration (DESC), then prefer 17:00–22:00 time range
7. Return top 3

### Participant Flow State Machine
```
entered name → pending
submitted availability + confirmed AI extraction → confirmed
```
Once `confirmed`, participant can still update (re-submit replaces previous availability record).

---

## First Steps (run in order)

```bash
npx create-next-app@latest easymeet --typescript --tailwind --app --src-dir --import-alias "@/*"
cd easymeet
npx shadcn-ui@latest init
npm install @supabase/supabase-js @supabase/ssr @google/generative-ai googleapis
```

Then:
1. Copy this file to project root as `CLAUDE.md`
2. Copy `docs/PRD.md` and `docs/SCHEMA.md` to `docs/`
3. Create `.env.local` with your keys
4. Run the SQL from `SCHEMA.md` in Supabase SQL Editor
5. Start building feature by feature following PRD.md order: F1 → F2 → F3 → F4 → F5 → F6 → F7 → F8

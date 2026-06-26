# EasyMeet — Product Requirements Document
Version 1.0 | June 2026 | AD5018 UTEC

---

## 1. Problem

Coordinating a group meetup via WhatsApp requires 18–25 messages exchanged over 1–3 days. The friction is so high that many meetups never happen — not for lack of desire, but because the coordination process exhausts everyone first.

Existing tools fail because they require structured input: When2Meet forces clicking every time block, Doodle only handles fixed date options, and shared calendars require everyone to use the same ecosystem.

---

## 2. Solution

EasyMeet gives the organizer a shareable link. Each participant submits availability however is natural for them (text, photo, voice, or Google Calendar). The AI extracts, compares, and ranks time slots — delivering the top 3 common windows in minutes.

---

## 3. Users

**Organizer** — Creates the room, shares the link, monitors responses, confirms the final slot. Needs zero technical background. Primary device: desktop or mobile.

**Participant** — Receives the link from the organizer. Submits availability in any format. Primary device: mobile (iOS or Android).

---

## 4. Core Constraint

Zero accounts required. No sign-up for anyone, ever. The room link is the only access mechanism.

---

## 5. Success Metric

A group of 3–5 people goes from "let's meet" to "agreed on a time" in under 5 minutes, measurable by timing 3 external user test groups in Week 12.

---

## 6. Features

Each feature is described with: route, user story, and acceptance criteria checkboxes. A feature is not complete until every checkbox passes.

---

### F1 — Landing Page
**Route**: `/`

**User Story**: As a visitor, I want to immediately understand what EasyMeet does and feel compelled to try it, so that I create a room without needing to read a manual.

**Acceptance Criteria**:
- [ ] Page fully loads in under 2 seconds on a 4G mobile connection
- [ ] **NAVBAR**: Logo left, "Cómo funciona" anchor link center, "Crear sala" coral button right — sticky on scroll
- [ ] **HERO**: Emotional headline (≤10 words), subheadline (1 sentence), primary CTA "Crear sala gratis →", secondary ghost link "Ver cómo funciona ↓", and a product mockup (screenshot or illustration) visible above the fold
- [ ] **PROBLEM SECTION**: Visual representation of a WhatsApp thread going back and forth. Stat: "18-25 mensajes. 1-3 días. Para quedar a tomar un café." No logo visible in this section — pure emotional hook
- [ ] **HOW IT WORKS**: 4 numbered steps with illustration/icon each: (1) Crea la sala, (2) Comparte el link, (3) Cada uno dice cuándo puede, (4) EasyMeet encuentra el momento perfecto
- [ ] **FORMAT SECTION**: Shows all 4 input formats (text, photo, voice, Google Calendar) as feature cards with brief description each
- [ ] **FINAL CTA**: "¿Listo para juntarte?" heading + "Crear sala gratis →" button + "Sin registro · Sin descarga · Gratis" subtext
- [ ] **FOOTER**: Logo + "Hecho con ❤️ en UTEC · Lima, Perú"
- [ ] Fully responsive at 375px, 768px, 1280px breakpoints
- [ ] No login or sign-up prompts anywhere on this page

---

### F2 — Create Room
**Route**: `/crear`

**User Story**: As an organizer, I want to create a room in under 30 seconds, so that I can start coordinating without friction.

**Acceptance Criteria**:
- [ ] Page shows a single focused form — no distractions
- [ ] **Field 1**: "¿Cómo se llama la reunión?" — required, max 60 characters, placeholder: "Ej. Cena del viernes, Cumple de Matías"
- [ ] **Field 2**: "Tu nombre" — required, 2–40 characters, placeholder: "¿Cómo te llaman?"
- [ ] **Field 3**: "¿En qué fechas buscar?" — optional, default "Próximas 2 semanas". Options: "Esta semana", "Próximas 2 semanas", "Próximo mes", "Fechas personalizadas" (shows date range picker)
- [ ] All fields validate inline (not just on submit) — error message appears below each field
- [ ] Submit button reads "Crear sala →", shows spinner while loading, disabled during request
- [ ] On success: redirect to `/sala/[id]/admin?key=[admin_key]`
- [ ] On error: show "No pudimos crear la sala. Inténtalo de nuevo." inline
- [ ] "Sin registro requerido" note below the button

---

### F3 — Organizer Dashboard
**Route**: `/sala/[id]/admin?key=[admin_key]`

**User Story**: As an organizer, I want to see in real time who has submitted their availability and share the link easily, so that I know when to expect results without constantly checking.

**Acceptance Criteria**:
- [ ] On load: validate `key` query param against `rooms.admin_key` in DB — mismatch redirects to `/` with error toast
- [ ] **HEADER**: Room name (H1), organizer name, date range, room status badge
- [ ] **PARTICIPANT LINK PANEL**: Displays `[BASE_URL]/sala/[id]` in a read-only input. "Copiar link" button copies to clipboard and shows "¡Copiado! ✓" for 2 seconds. "Compartir por WhatsApp" button opens `https://wa.me/?text=` with pre-filled message: "Te invito a coordinar nuestra reunión por EasyMeet: [URL]"
- [ ] **PARTICIPANT LIST**: Each participant shows avatar (initials), name, and status dot — green (confirmed) or amber (pending)
- [ ] **PROGRESS INDICATOR**: "X de Y confirmaron" with a progress bar
- [ ] All participant statuses update in real time via Supabase Realtime — no page refresh needed
- [ ] **EMPTY STATE** (0 participants): "Aún nadie ha entrado. Comparte el link con tu grupo."
- [ ] **ALL CONFIRMED STATE**: Progress bar fills, shows "¡Todos listos! 🎉" and "Ver los mejores horarios →" button (coral, prominent)
- [ ] "Ver los mejores horarios →" redirects to `/sala/[id]/resultado?key=[admin_key]`

---

### F4 — Participant Entry
**Route**: `/sala/[id]`

**User Story**: As a participant, I want to join the room without creating an account, so that the process is frictionless from the moment I open the link.

**Acceptance Criteria**:
- [ ] Shows room name (prominent) and "Te invita: [organizer_name]"
- [ ] Shows participant count: "X personas ya confirmaron su disponibilidad"
- [ ] Single field: "¿Cuál es tu nombre?" — required, 2–40 characters
- [ ] Submit button: "Entrar →" — shows spinner while loading
- [ ] On success: stores `participant_id` in URL as query param, transitions to availability input screen (F5) on same page
- [ ] If URL already contains valid `participant_id`: skip entry, go directly to correct state (pending → F5, confirmed → F7)
- [ ] **Room closed**: "Esta sala ya terminó. Quedaron para el [formatted_date]." No entry form shown.
- [ ] **Room expired**: "Este link venció." + "Crear tu propia sala →" CTA
- [ ] **Room not found**: "Este link no es válido." + "Crear tu propia sala →" CTA

---

### F5 — Availability Input
**Route**: `/sala/[id]?participant=[id]` (post-entry state)

**User Story**: As a participant, I want to submit my availability in whatever format is easiest for me, so that I don't have to adapt to the tool.

**Acceptance Criteria — General**:
- [ ] Greeting: "Hola, [name] 👋" + "¿Cuándo puedes para [room_name]?"
- [ ] Context line: "Buscamos horarios del [start_date] al [end_date]"
- [ ] 4 format tabs: ✏️ Texto · 📷 Foto · 🎙 Voz · 📅 Google Calendar
- [ ] Default active tab: Texto
- [ ] Tab switch uses smooth `transition-all duration-200`

**Acceptance Criteria — Texto**:
- [ ] Large textarea, min-height 120px
- [ ] Placeholder cycles every 3 seconds through: "Puedo el jueves de tarde..." → "El viernes todo el día pero el sábado no..." → "Cualquier día excepto el lunes..."
- [ ] Minimum 10 characters to enable submit
- [ ] Button: "Analizar →" (coral)

**Acceptance Criteria — Foto**:
- [ ] Drag-and-drop zone with dashed border + icon + "Arrastra tu horario aquí" + "o toca para subir"
- [ ] Accepts: `.jpg`, `.jpeg`, `.png`, `.webp`, `.heic` — max 10MB
- [ ] Shows thumbnail preview after selection with file name and size
- [ ] "Cambiar foto" link to re-select
- [ ] Button: "Analizar foto →" (coral)
- [ ] Wrong file type: inline error "Solo se aceptan imágenes (JPG, PNG, WEBP)"
- [ ] File too large: inline error "La imagen no puede superar 10MB"

**Acceptance Criteria — Voz**:
- [ ] Large circular mic button (coral, 80px diameter)
- [ ] Instruction: "Toca para grabar · máximo 60 segundos"
- [ ] While recording: button pulses, waveform animation, countdown timer
- [ ] After recording: shows duration, "▶ Escuchar" play button, "↺ Volver a grabar" link
- [ ] Button: "Analizar audio →" (coral, appears after recording)
- [ ] Stops automatically at 60 seconds

**Acceptance Criteria — Google Calendar**:
- [ ] Explanation: "Conecta tu calendario y EasyMeet detectará automáticamente cuándo estás libre."
- [ ] Button: "Conectar Google Calendar" with Google's logo
- [ ] Opens Google OAuth consent screen in same window
- [ ] On return: shows extracted free slots as a visual list for review
- [ ] Same confirmation flow as other formats (F6)
- [ ] If user denies access: "Permiso denegado. Puedes usar texto, foto o voz en su lugar."

---

### F6 — AI Confirmation
**Route**: Same page, post-analysis state

**User Story**: As a participant, I want to verify the AI understood my availability correctly before it's saved, so that inaccurate data doesn't ruin the result.

**Acceptance Criteria**:
- [ ] **Loading state**: "La IA está leyendo tu disponibilidad..." + spinner. Lasts 2–5 seconds.
- [ ] **Success state**: "Esto es lo que entendí:" header + list of extracted slots
- [ ] Each slot shows: weekday, full date, time range — with green ✓ (available) or red ✗ (not available)
- [ ] Button: "Sí, está correcto ✓" (primary coral)
- [ ] Button: "Editar" (outline)
- [ ] **Edit mode**: each slot becomes editable — toggle available/unavailable, time pickers for start/end. "Guardar cambios" button saves and proceeds.
- [ ] On confirm (either path): calls `POST /api/availability`, then transitions to F7
- [ ] **Gemini error state**: "No pudimos analizar tu disponibilidad. Por favor intenta con texto." + tabs reset to Texto

---

### F7 — Participant Success Screen
**Route**: Same page, post-confirmation state

**User Story**: As a participant, I want confirmation that my submission was received and visibility of the group's progress, so that I trust the process is working.

**Acceptance Criteria**:
- [ ] "¡Listo, [name]! ✅" heading
- [ ] "Tu disponibilidad quedó guardada." subtext
- [ ] Participant list showing all members with status indicators (real-time via Supabase)
- [ ] "¿Quieres actualizar tu disponibilidad?" link at the bottom — clicking returns to F5 (pre-fills previous input type)
- [ ] No further action required from participant

---

### F8 — Results
**Route**: `/sala/[id]/resultado?key=[admin_key]`

**User Story**: As an organizer, I want to see the best common time slots ranked by quality so I can confirm the final meetup time in one click.

**Acceptance Criteria**:
- [ ] Validates `key` — mismatch redirects to `/`
- [ ] On load: calls `POST /api/results/[id]`, shows loading state "Calculando los mejores horarios..."
- [ ] **BEST SLOT**: Full coral gradient card, "✨ Mejor opción" label, day + full date + time range + "Todos disponibles" badge
- [ ] **SLOTS 2–3**: Muted style with rank badge (#2, #3), same info structure
- [ ] Clicking a card selects it (highlighted border)
- [ ] "Confirmar [day] [date] · [time]" button — disabled until one slot selected, text updates dynamically
- [ ] On confirm: `PATCH /api/rooms/[id]` sets status to 'completed' and saves selected_slot, then `DELETE /api/availability` for all room availabilities
- [ ] **Post-confirm screen**: "¡Quedaron para el [date]! 🎉" heading + WhatsApp share button with message "¡Quedamos el [date] a las [time]! 🎉 [room_name]"
- [ ] **0 overlapping slots**: "No encontramos horarios en común para todo el grupo. Considera ampliar el rango de fechas."
- [ ] **1–2 slots found**: Show however many exist with note "Solo encontramos [n] horario(s) en común."

---

## 7. Out of Scope — MVP v1

These are explicitly not part of this delivery. Do not implement them.

- Email or push notifications sent by the platform
- User accounts, login, or session history
- Recurring meetings
- Outlook / Microsoft Calendar integration
- More than 10 participants per room
- Dark mode
- Multiple languages (Spanish only)
- Admin panel or analytics

---

## 8. Non-Functional Requirements

| Requirement | Target |
|------------|--------|
| Page load (mobile 4G) | < 2 seconds |
| Gemini analysis response | < 5 seconds |
| Supabase Realtime latency | < 1 second |
| Supported browsers | Chrome, Safari, Firefox (last 2 versions) |
| Mobile support | iOS Safari 15+, Chrome Android |
| Participants per room | Max 10 |
| Room lifespan | 7 days from creation |
| Image upload size | Max 10MB |
| Voice recording length | Max 60 seconds |

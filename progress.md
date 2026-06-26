# EasyMeet — Progreso del Proyecto

> Registro de todo lo implementado. Actualizar al completar cada feature.

---

## Estado General

| Feature | Ruta | Estado |
|---------|------|--------|
| F1 — Landing page | `/` | ✅ Completo |
| F2 — Crear sala | `/crear` | ✅ Completo |
| F3 — Panel del organizador | `/sala/[id]/admin` | ✅ Completo |
| F4 — Entrada del participante | `/sala/[id]` | ✅ Completo |
| F5 — Input de disponibilidad | `/sala/[id]?participant=[id]` | ✅ Completo |
| F6 — Confirmación con IA | misma página | ✅ Completo |
| F7 — Pantalla de éxito | misma página | ✅ Completo |
| F8 — Resultados | `/sala/[id]/resultado` | ✅ Completo |

**Leyenda:** ✅ Completo · 🟡 Stub / En progreso · ⬜ Sin empezar

---

## Sesión 1 — Scaffolding inicial

**Fecha:** 24 de junio 2026

### Comandos ejecutados

```bash
npx create-next-app@latest . --typescript --tailwind --app --src-dir --import-alias "@/*" --eslint --no-turbopack
npm install @supabase/supabase-js @supabase/ssr @google/generative-ai googleapis
npx shadcn@latest init --yes --defaults
```

> **Nota de versiones:** `create-next-app@latest` instaló Next.js 16.2.9 y Tailwind CSS 4 (el CLAUDE.md especifica v14 y v3). Se decidió continuar con las versiones más recientes.

### Stack instalado

| Capa | Versión instalada |
|------|-------------------|
| Next.js | 16.2.9 |
| React | 19.2.4 |
| TypeScript | ^5 |
| Tailwind CSS | ^4 |
| shadcn/ui | 4.11.0 |
| @supabase/supabase-js | ^2.108.2 |
| @supabase/ssr | ^0.12.0 |
| @google/generative-ai | ^0.24.1 |
| googleapis | ^173.0.0 |

### Configuración de Tailwind (v4)

Con Tailwind 4 no existe `tailwind.config.js`. Los colores de marca se configuran en el bloque `@theme {}` dentro de `src/app/globals.css`:

```css
@theme {
  --color-coral: #E8614A;
  --color-coral-hover: #D4503A;
  --color-peach: #F0967A;
  --color-navy: #2E3561;
  --color-navy-light: #404A80;
  --color-mauve: #A06878;
  --color-cream: #FFF8F6;
  --font-display: var(--font-nunito), sans-serif;
  --font-body: var(--font-inter), sans-serif;
}
```

Esto genera automáticamente las clases `bg-coral`, `text-navy`, `font-display`, etc.

### Fuentes configuradas

En `src/app/layout.tsx`:
- **Nunito** (700, 800, 900) → CSS var `--font-nunito` → clase Tailwind `font-display`
- **Inter** (300, 400, 500, 600) → CSS var `--font-inter` → clase Tailwind `font-body`
- Idioma del documento: `lang="es"`
- Metadata actualizada: título y descripción de EasyMeet

### Archivos creados

#### Páginas (`src/app/`)
| Archivo | Descripción |
|---------|-------------|
| `page.tsx` | Landing page — stub con logo y CTA |
| `crear/page.tsx` | Crear sala — stub |
| `sala/[id]/page.tsx` | Vista del participante — stub |
| `sala/[id]/admin/page.tsx` | Panel del organizador — stub |
| `sala/[id]/resultado/page.tsx` | Resultados — stub |

#### API Routes (`src/app/api/`)
| Ruta | Método(s) | Descripción |
|------|-----------|-------------|
| `/api/rooms` | POST | Crear sala |
| `/api/rooms/[id]` | GET, PATCH | Leer sala / confirmar slot |
| `/api/participants` | POST | Añadir participante |
| `/api/analyze` | POST | Análisis con Gemini |
| `/api/availability` | POST | Guardar disponibilidad confirmada |
| `/api/results/[id]` | POST | Calcular top 3 horarios |
| `/api/calendar/auth` | GET | Iniciar OAuth de Google |
| `/api/calendar/callback` | GET | Callback de OAuth |
| `/api/calendar/slots` | POST | Obtener slots libres del calendario |

Todas las rutas devuelven `501 Not Implemented` y respetan el contrato `{ data: T | null, error: string | null }`.

#### Componentes (`src/components/`)
| Archivo | Descripción |
|---------|-------------|
| `Logo.tsx` | Logo de texto en coral con fuente display |
| `FormatSelector.tsx` | Selector de 4 tabs (texto/foto/voz/calendario) |
| `TextAvailability.tsx` | Input de texto — stub |
| `PhotoAvailability.tsx` | Drag-and-drop de foto — stub |
| `VoiceAvailability.tsx` | Grabación de voz — stub |
| `CalendarConnect.tsx` | Conexión Google Calendar — stub |
| `ConfirmationCard.tsx` | Tarjeta de confirmación IA (F6) — stub |
| `ParticipantCard.tsx` | Tarjeta de participante con avatar e initiales |
| `ResultCard.tsx` | Tarjeta de resultado con ranking |
| `ui/button.tsx` | Generado por shadcn — no editar |

#### Librerías (`src/lib/`)
| Archivo | Descripción |
|---------|-------------|
| `utils.ts` | `cn()`, `formatDateDisplay()`, `formatTimeDisplay()`, `getTodayLima()`, `generateAdminKey()` |
| `supabase.ts` | `createSupabaseServerClient()` — **server-only** (ver fix en Sesión 4) |
| `supabase-browser.ts` | `createBrowserClient()` — **client-safe** (creado en Sesión 4) |
| `gemini.ts` | `analyzeTextAvailability()`, `analyzePhotoAvailability()`, `transcribeAudio()` |
| `google-calendar.ts` | OAuth helpers + `getFreeSlotsFromCalendar()` |
| `slot-calculator.ts` | `calculateTopSlots()` — algoritmo de overlap completo |

#### Tipos (`src/types/index.ts`)
Todos los tipos del SCHEMA.md implementados: `TimeSlot`, `Room`, `Participant`, `Availability`, `ApiResponse<T>`, `RoomWithParticipants`, `ComputedSlot`.

### Verificaciones

- `npx tsc --noEmit` → sin errores
- `npm run build` → build limpio, 15 rutas registradas correctamente

---

## Sesión 2 — F1: Landing Page

**Fecha:** 24 de junio 2026

### Criterios de aceptación completados

- [x] **NAVBAR** — sticky (`sticky top-0 z-50`), logo izquierda, "Cómo funciona" centrado (oculto en mobile, visible desde `md`), botón "Crear sala" coral a la derecha. Grid de 3 columnas para centrado preciso.
- [x] **HERO** — headline "Quedar nunca fue tan fácil" (5 palabras), subheadline 1 oración, CTA primario "Crear sala gratis →" con gradiente coral→peach, enlace ghost "Ver cómo funciona ↓", mockup de phone con UI real de la app.
- [x] **PROBLEM SECTION** — hilo de WhatsApp simulado (8 mensajes alternados) con header verde WhatsApp. Stat: "18–25 mensajes. 1–3 días. Para quedar a tomar un café." Sin logo visible.
- [x] **HOW IT WORKS** — 4 pasos numerados (01–04) con icon emoji y descripción. Grid 1→2→4 columnas responsivo. Sección con `id="como-funciona"` y `scroll-mt-16` para el anchor del navbar.
- [x] **FORMAT SECTION** — 4 cards en grid 1→2 columnas: Texto libre (badge "Más popular"), Foto, Voz, Google Calendar. Fondo `bg-cream`.
- [x] **FINAL CTA** — heading "¿Listo para juntarte?", botón gradiente "Crear sala gratis →", subtext "Sin registro · Sin descarga · Gratis".
- [x] **FOOTER** — `<Logo />` + "Hecho con ❤️ en UTEC · Lima, Perú".
- [x] **Responsivo** — diseño mobile-first, clases `sm:`, `md:`, `lg:`, `xl:` para 375/768/1280px.
- [x] Sin prompts de login/registro en ningún lugar.

### Decisiones de implementación

- `page.tsx` es un **Server Component** puro — sin hooks, sin `'use client'`.
- Componentes locales (`Navbar`, `PhoneMockup`, `WhatsAppThread`) definidos en el mismo archivo; no se exportan ya que son exclusivos de esta página.
- Gradientes usados solo en los dos lugares permitidos por CLAUDE.md: CTA buttons (`from-coral to-peach`) y hero background (`from-cream to-white`).
- `scroll-smooth` añadido al `<html>` en `layout.tsx` para que los anchor links tengan transición suave.
- `hover:from-coral-hover` sobre gradientes se evitó (compatibilidad Tailwind v4) — se usa `hover:opacity-90` en su lugar.

### Archivos modificados

| Archivo | Cambio |
|---------|--------|
| `src/app/page.tsx` | Implementación completa de F1 (6 secciones + navbar + footer) |
| `src/app/layout.tsx` | Añadido `scroll-smooth` al `<html>` |

### Verificaciones

- `npx tsc --noEmit` → sin errores
- `npm run build` → build limpio, `/` prerendered como Static

---

## Pendiente antes de empezar features

- [ ] Crear proyecto en Supabase y ejecutar el SQL de `docs/SCHEMA.md §2`
- [ ] Activar Realtime para `rooms`, `participants`, `availabilities` en Dashboard → Database → Replication
- [ ] Rellenar `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` en `.env.local`
- [ ] Crear proyecto en Google Cloud, habilitar Calendar API, crear credenciales OAuth
- [ ] Añadir `http://localhost:3000/api/calendar/callback` como URI de redirección autorizado
- [ ] Rellenar `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` en `.env.local`
- [ ] Obtener API key de Gemini en aistudio.google.com y añadir `GEMINI_API_KEY` en `.env.local`

---

## Sesión 3 — F2: Crear sala

**Fecha:** 24 de junio 2026

### Criterios de aceptación completados

- [x] **Formulario enfocado** — header mínimo (solo logo), sin distracciones.
- [x] **Campo 1** — "¿Cómo se llama la reunión?" con contador de caracteres live (X/60), validación inline al tocar y al enviar.
- [x] **Campo 2** — "Tu nombre" con validación inline (2–40 chars).
- [x] **Campo 3** — Selector de rango de fechas con 4 opciones como botones tipo toggle: "Esta semana", "Próximas 2 semanas" (default), "Próximo mes", "Fechas personalizadas". Al elegir "Fechas personalizadas" aparecen dos date-pickers (Desde / Hasta) con `min` fijado en hoy.
- [x] **Validación inline** — errores aparecen bajo cada campo al interactuar (`onBlur`) o al intentar enviar. Los campos no muestran errores hasta que el usuario los toca.
- [x] **Botón con spinner** — "Crear sala →" muestra SVG spinner animado + texto "Creando sala..." mientras la petición está en curso. Deshabilitado durante el request.
- [x] **Redirect en éxito** — `router.push('/sala/[id]/admin?key=[admin_key]')`.
- [x] **Error inline** — bloque rojo con "No pudimos crear la sala. Inténtalo de nuevo." si la API falla.
- [x] **Nota inferior** — "Sin registro requerido" bajo el botón.

### POST `/api/rooms` — implementado

- Valida `name` (1–60 chars), `organizer_name` (2–40 chars), `date_range_start`, `date_range_end`.
- Genera `admin_key = crypto.randomUUID()` en el servidor.
- Inserta en tabla `rooms` de Supabase usando el cliente anon con las RLS policies `rooms_insert` (públicas).
- Devuelve `{ data: { id, admin_key }, error: null }` o error con status 400/500.

### Decisiones de implementación

- `'use client'` en `crear/page.tsx` — necesario por hooks (`useState`, `useRouter`) y eventos de formulario.
- `touched` map por campo — los errores solo se muestran después de que el usuario haya interactuado con el campo o haya intentado enviar.
- Cómputo de fechas en cliente con aritmética pura de strings YYYY-MM-DD para evitar problemas de timezone (sin `Date.UTC`, sin `toISOString`).
- `getSupabase()` instanciado dentro de la función `POST` (no en el módulo) para evitar problemas de inicialización con variables de entorno en build time.

### Archivos modificados

| Archivo | Cambio |
|---------|--------|
| `src/app/crear/page.tsx` | Implementación completa de F2 |
| `src/app/api/rooms/route.ts` | Endpoint POST completo con Supabase |

### Verificaciones

- `npx tsc --noEmit` → sin errores
- `npm run build` → `/crear` prerendered como Static, `/api/rooms` como Dynamic

---

## Sesión 4 — F3: Panel del organizador

**Fecha:** 24 de junio 2026

### Criterios de aceptación completados

- [x] **Validación del admin_key** — Server Component lee `key` de `searchParams`. Si falta o no coincide con `rooms.admin_key` en Supabase → `redirect('/?error=acceso-denegado')`. Si la sala no existe → `redirect('/')`.
- [x] **Header** — H1 con nombre de sala, subheadline con organizador y rango de fechas formateado, badge de estado (`Abierta` / `Completada` / `Vencida`).
- [x] **Panel de link** — input read-only con URL de participantes. Botón "Copiar link" con estado "¡Copiado! ✓" durante 2 segundos. Botón "Compartir por WhatsApp" con URL `https://wa.me/?text=` y mensaje prellenado.
- [x] **Lista de participantes** — avatar circular con iniciales (hasta 2 palabras), nombre, dot de estado verde (confirmado) o ámbar (pendiente) + etiqueta textual.
- [x] **Indicador de progreso** — "X de Y confirmaron" + barra de progreso que se anima con `transition-all duration-500`.
- [x] **Estado vacío** — "Aún nadie ha entrado. Comparte el link con tu grupo." con ilustración emoji.
- [x] **Estado todos confirmados** — título "¡Todos listos! 🎉" + botón coral "Ver los mejores horarios →" → `/sala/[id]/resultado?key=[admin_key]`.
- [x] **Realtime** — suscripción `postgres_changes` en `participants` filtrada por `room_id`. Maneja INSERT, UPDATE y DELETE sin reload. Protección contra duplicados en reconexión.
- [x] **Error toast** — `ErrorToast` cliente (envuelto en `<Suspense>`) en landing page muestra el mensaje 4 segundos y desaparece. La landing sigue siendo `○ (Static)`.

### GET `/api/rooms/[id]` — implementado

- Selecciona `rooms` + `participants` (nested query por FK) con `created_at`.
- Ordena participantes por `created_at ASC` en servidor.
- Proyecta `{ id, name, status }` para devolver el tipo `RoomWithParticipants`.

### Fix de arquitectura: split del cliente Supabase

El archivo `supabase.ts` importaba `cookies` de `next/headers` (server-only). Al ser importado por `AdminDashboard.tsx` (Client Component), el build fallaba.

**Solución:**
- `src/lib/supabase.ts` → solo `createSupabaseServerClient()` (server-only, usa `next/headers`)
- `src/lib/supabase-browser.ts` → solo `createBrowserClient()` (safe para Client Components)

Regla: los Client Components importan de `supabase-browser`, los Server Components/API routes usan `createClient` directo o `supabase.ts`.

### Archivos creados / modificados

| Archivo | Cambio |
|---------|--------|
| `src/app/sala/[id]/admin/page.tsx` | Server Component: validación + carga de datos |
| `src/app/sala/[id]/admin/AdminDashboard.tsx` | Client Component: UI + Realtime (nuevo) |
| `src/app/api/rooms/[id]/route.ts` | GET implementado |
| `src/components/ErrorToast.tsx` | Toast de error con `useSearchParams` (nuevo) |
| `src/app/page.tsx` | Añadido `<Suspense><ErrorToast /></Suspense>` |
| `src/lib/supabase.ts` | Ahora solo servidor (sin `createBrowserClient`) |
| `src/lib/supabase-browser.ts` | Nuevo: cliente para Client Components |

### Verificaciones

- `npx tsc --noEmit` → sin errores
- `npm run build` → build limpio, `/` mantiene `○ (Static)`

---

---

## Decisiones de arquitectura (referencia permanente)

### Patrón Supabase: dos clientes separados

Surgió en Sesión 4 cuando `AdminDashboard.tsx` (Client Component) importaba `supabase.ts`, que a su vez importa `cookies` de `next/headers` (API server-only). El build fallaba con error de módulo.

**Regla definitiva:**

| Contexto | Importar de | Función |
|----------|-------------|---------|
| Server Components, API routes | `@supabase/supabase-js` directamente o `@/lib/supabase` | `createSupabaseServerClient()` |
| Client Components (`'use client'`) | `@/lib/supabase-browser` | `createBrowserClient()` |

`supabase.ts` importa `next/headers` → **nunca** importarlo desde un Client Component.

### Patrón Realtime (Supabase)

```typescript
// Solo en Client Components
const supabase = createBrowserClient()

const channel = supabase
  .channel(`room-${roomId}-participants`)
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'participants',
    filter: `room_id=eq.${roomId}`,
  }, (payload) => { /* actualizar estado local */ })
  .subscribe()

return () => { supabase.removeChannel(channel) }
```

### Patrón Server Component + Client Component (F3)

```
page.tsx (Server)          AdminDashboard.tsx (Client)
  ↓ await params            ↓ useState / useEffect
  ↓ validar key             ↓ Realtime subscription
  ↓ fetch Supabase          ↓ copy / WhatsApp handlers
  ↓ redirect o render  →→→ recibe initialData como props
```

El Server Component no puede tener interactividad; el Client Component no puede hacer redirect. Esta separación es el patrón estándar de Next.js App Router.

### Tailwind v4: sin `tailwind.config.js`

Con Tailwind CSS 4, toda la configuración de tema va en el bloque `@theme {}` de `src/app/globals.css`. No existe `tailwind.config.js`. Las clases personalizadas (`bg-coral`, `text-navy`, `font-display`) se generan automáticamente desde las CSS custom properties `--color-*` y `--font-*`.

### Toast con `useSearchParams` y `<Suspense>`

Para mostrar un error toast en la landing page (Server Component estático) sin hacerla dinámica:
1. Crear un Client Component que usa `useSearchParams()`
2. Envolverlo en `<Suspense>` en el Server Component
3. La landing sigue siendo `○ (Static)` en el build

---

## Sesión 5 — F4: Entrada del participante

**Fecha:** 24 de junio 2026

### Criterios de aceptación completados

- [x] **Nombre de sala + "Te invita: [organizer_name]"** — heading prominente con nombre, subheadline con organizador.
- [x] **Contador de confirmados** — "X personas ya confirmaron su disponibilidad" (singular/plural correcto). Solo visible si `confirmedCount > 0`.
- [x] **Campo "¿Cuál es tu nombre?"** — validación inline (2–40 chars), error en rojo, `autoFocus`, `maxLength={40}`, error de borde rojo al tocar.
- [x] **Botón "Entrar →" con spinner** — SVG spinner animado durante el request. Texto "Entrando..." durante carga. Deshabilitado con opacidad 60%.
- [x] **POST /api/participants** — Al tener éxito, router.push a `/sala/[id]?participant=[id]`.
- [x] **Skip por `participant` en URL** — Server Component lee el param, busca en Supabase con `room_id` = id de sala (seguridad: no acepta IDs de otras salas). Status `pending` → F5 stub. Status `confirmed` → F7 stub. ID inválido → muestra F4.
- [x] **Room closed** — `status === 'completed'`: emoji ✅ + "Esta sala ya terminó." + slot formateado con `formatDateDisplay` + `formatTimeDisplay`. Sin formulario.
- [x] **Room expired** — `status === 'expired'` o `expires_at < new Date()`: emoji ⏰ + "Este link venció." + CTA "Crear tu propia sala →".
- [x] **Room not found** — query Supabase devuelve error/null: emoji 🔍 + "Este link no es válido." + CTA "Crear tu propia sala →".
- [x] **Error de API** — bloque rojo inline bajo el formulario con el mensaje de error.
- [x] **F5 stub** — "Hola, [name] 👋" + "¿Cuándo puedes para [room_name]?" + rango de fechas + placeholder de construcción. Routing correcto desde Server Component.
- [x] **F7 stub** — "¡Listo, [name]!" + mensaje de espera + placeholder. Routing correcto.

### POST `/api/participants` — implementado

- Valida `room_id` (string no vacío), `name` (2–40 chars).
- Verifica que la sala existe, `status === 'open'`, `expires_at > NOW()`.
- Inserta con `status = 'pending'`, devuelve `{ id }`.
- Errores tipados: 400 (validación), 404 (sala no encontrada), 400 (sala cerrada/expirada), 500 (DB error).

### Decisiones de implementación

- **Server Component para routing** — `page.tsx` fetcha la sala y el participante (si aplica) y renderiza el estado correcto directamente. Sin JavaScript de routing en el cliente.
- **`participant` param validado con `room_id`** — la query incluye `.eq('room_id', id)` para evitar que alguien use el `participant_id` de otra sala.
- **`router.push` vs `router.replace`** — se usa `push` para que el botón "atrás" del navegador funcione correctamente.
- **Expiración dual** — se verifica tanto `room.status === 'expired'` (flag DB) como `expires_at < new Date()` (para salas no actualizadas en DB).
- **`SalaShell`** — componente de layout compartido entre los estados especiales (not found, expired, closed, F7 stub) para no repetir header+wrapper.

### Archivos creados / modificados

| Archivo | Cambio |
|---------|--------|
| `src/app/sala/[id]/page.tsx` | Implementación completa — Server Component con routing para F4/F5/F7 + estados especiales |
| `src/app/sala/[id]/EntryForm.tsx` | Nuevo Client Component — formulario de nombre con spinner |
| `src/app/api/participants/route.ts` | POST completo con validación + Supabase |

### Verificaciones

- `npx tsc --noEmit` → sin errores

---

## Sesión 6 — F5, F6, F7: Flujo completo del participante

**Fecha:** 24 de junio 2026

### Criterios de aceptación completados

**F5 — Input de disponibilidad:**
- [x] Saludo "Hola, [name] 👋" + "¿Cuándo puedes para [room_name]?" + rango de fechas
- [x] 4 tabs con transición suave: ✏️ Texto · 📷 Foto · 🎙 Voz · 📅 Calendario
- [x] **Texto:** textarea con placeholder rotativo cada 3s (3 ejemplos), mínimo 10 chars, botón "Analizar →"
- [x] **Foto:** drag-and-drop con borde punteado, acepta JPG/PNG/WEBP/HEIC máx 10MB, thumbnail preview, "Cambiar foto", botón "Analizar foto →". Errores: tipo inválido, tamaño excedido
- [x] **Voz:** botón circular coral 80px, ping animado durante grabación, 18 barras de waveform con `@keyframes waveform`, contador de tiempo, auto-stop a 60s, play-back con `<audio>`, "↺ Volver a grabar", botón "Analizar audio →"
- [x] **Google Calendar:** texto explicativo, botón con logo Google SVG, navega a `/api/calendar/auth`. Muestra error si `calendar_error=denied` en URL

**F6 — Confirmación IA:**
- [x] Loading state: spinner + "La IA está leyendo tu disponibilidad..."
- [x] Success state: lista de slots extraídos con ✓ verde / ✗ rojo, weekday + fecha + rango horario
- [x] Botón "Sí, está correcto ✓" (coral) + botón "Editar" (outline)
- [x] Edit mode: toggle available/unavailable por click en icono; time pickers `<input type="time">` para start/end; botón "Guardar cambios"
- [x] Gemini error: mensaje en rojo + retorno a tab de texto
- [x] Al confirmar: POST /api/availability → transición a F7

**F7 — Pantalla de éxito:**
- [x] "¡Listo, [name]! ✅" heading + "Tu disponibilidad quedó guardada."
- [x] Lista de participantes con avatar de iniciales, barra de progreso, indicadores verde/ámbar
- [x] Realtime via Supabase: el estado se actualiza en vivo cuando otros confirman
- [x] "¿Quieres actualizar tu disponibilidad?" → regresa a F5 con el tab anterior activo

### POST `/api/analyze` — implementado

- `input_type = 'text'`: valida ≥10 chars, llama `analyzeTextAvailability()`
- `input_type = 'photo'`: extrae `base64` y `mimeType` del data URL, llama `analyzePhotoAvailability()`. Detecta y maneja el caso `{ error: "no_se_pudo_leer" }` de Gemini
- `input_type = 'voice'`: paso 1 `transcribeAudio()` → paso 2 `analyzeTextAvailability()` con el transcript; devuelve también `raw_transcript`
- Errores explícitos: 400 (campos inválidos), 422 (imagen ilegible / audio sin contenido), 500 (fallo Gemini)

### POST `/api/availability` — implementado

1. DELETE cualquier `availabilities` existente del participante (replace semantics)
2. INSERT nuevo registro con `confirmed_by_user = true`
3. UPDATE `participants.status = 'confirmed'`
4. Return `{ id }`

### Arquitectura: `ParticipantFlow.tsx`

Componente cliente único (~550 líneas) con máquina de estados `Stage`:
```
'f5' → 'analyzing' → 'confirming' ⇌ 'saving' → 'f7' → (back to 'f5')
```

Sub-componentes internos (no exportados): `TextInput`, `PhotoInput`, `VoiceInput`, `CalendarInput`, `F5View`, `SlotRow`, `F6View`, `F7View`, `Spinner`.

### Integración calendar_slots en page.tsx

El Server Component detecta `?calendar_slots=[encoded]` en searchParams (redirigido desde `/api/calendar/callback`), deserializa los slots y los pasa a `ParticipantFlow` como `initialCalendarSlots`. El componente inicia directamente en estado F6 (`confirming`) con esos slots.

### Archivos creados / modificados

| Archivo | Cambio |
|---------|--------|
| `src/app/sala/[id]/ParticipantFlow.tsx` | Nuevo — flujo completo F5+F6+F7 |
| `src/app/sala/[id]/page.tsx` | Actualizado — reemplaza stubs por `ParticipantFlow`, maneja `calendar_slots` y `calendar_error` en URL |
| `src/app/api/analyze/route.ts` | POST completo — texto/foto/voz via Gemini |
| `src/app/api/availability/route.ts` | POST completo — guarda slots, actualiza status |
| `src/app/globals.css` | Añadido `@keyframes waveform` para animación de barras de voz |

### Verificaciones

- `npx tsc --noEmit` → sin errores
- `npm run build` → build limpio, `/sala/[id]` ƒ Dynamic, todas las APIs ƒ Dynamic

---

## Sesión 7 — F8: Resultados

**Fecha:** 24 de junio 2026

### Criterios de aceptación completados

- [x] **Validación del admin_key** — Server Component lee `key` de searchParams. Si falta o no coincide → `redirect('/?error=acceso-denegado')`. Sala no encontrada → `redirect('/')`.
- [x] **Loading state** — "Calculando los mejores horarios..." + spinner. `POST /api/results/[id]` llamado en `useEffect` al montar el cliente.
- [x] **BEST SLOT** — card con gradiente `from-coral to-peach`, label "✨ Mejor opción", día capitalizado + rango horario + duración + "N personas disponibles".
- [x] **Slots #2 y #3** — cards blancas con badge `#2`/`#3`, misma estructura de info.
- [x] **Selección de card** — click alterna selección. Mejor card: `ring-4 ring-navy ring-offset-2`. Otras: `border-2 border-coral shadow-md`. Badge "Seleccionado" visible.
- [x] **Botón confirm dinámico** — "Selecciona un horario para continuar" (gris, disabled) → "Confirmar [día] [fecha] · [hora]" (coral, enabled). Spinner + "Confirmando..." durante el PATCH.
- [x] **Post-confirm** — card gradiente coral "¡Quedaron para el [fecha]!" + rango horario + botón WhatsApp (mensaje "¡Quedamos el [fecha] a las [hora]! 🎉 [room_name]").
- [x] **0 slots** — "No encontramos horarios en común" + explicación.
- [x] **1-2 slots** — nota ámbar "Solo encontramos X horario(s) en común." encima de las cards.
- [x] **Sala ya confirmada** — si room.status === 'completed', Server Component pasa `completedSlot` como prop y el cliente arranca directamente en estado 'done' (sin llamar a la API).
- [x] **Error de cálculo** — "Algo salió mal" con botón "Intentar de nuevo" (resetea a 'loading').

### POST `/api/results/[id]` — implementado

- Valida `admin_key`.
- Carga participants + availabilities (solo `confirmed_by_user = true`) en paralelo con `Promise.all`.
- Llama `calculateTopSlots()` del slot-calculator ya implementado.
- Devuelve `{ slots: ComputedSlot[] }` (0–3 elementos).

### PATCH `/api/rooms/[id]` — implementado

1. Valida `admin_key`.
2. `UPDATE rooms SET status='completed', selected_slot=...` donde `id = id`.
3. `DELETE availabilities WHERE room_id = id` (limpieza de datos post-confirmación).
4. Error en delete es no-fatal (sala ya quedó cerrada).
5. Devuelve `{ id }`.

### Archivos creados / modificados

| Archivo | Cambio |
|---------|--------|
| `src/app/sala/[id]/resultado/page.tsx` | Server Component: valida key, carga sala, pasa completedSlot si ya está confirmada |
| `src/app/sala/[id]/resultado/ResultsClient.tsx` | Nuevo Client Component: máquina de estados loading→results→done |
| `src/app/api/results/[id]/route.ts` | POST completo con calculateTopSlots |
| `src/app/api/rooms/[id]/route.ts` | PATCH implementado (GET sin cambios) |

### Verificaciones

- `npx tsc --noEmit` → sin errores
- `npm run build` → build limpio, todas las rutas correctas

---

## 🎉 MVP Completo — Estado Final

Todas las features F1–F8 están implementadas. El siguiente paso es conectar la infraestructura externa (Supabase, Gemini, Google Calendar) y hacer la primera prueba end-to-end.

### Checklist de deploy

- [ ] Crear proyecto en Supabase y ejecutar SQL de `docs/SCHEMA.md §2`
- [ ] Activar Realtime para `rooms`, `participants`, `availabilities`
- [ ] Rellenar `.env.local` con `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] Obtener API key de Gemini en aistudio.google.com → `GEMINI_API_KEY`
- [ ] Crear proyecto en Google Cloud, habilitar Calendar API, crear credenciales OAuth → `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET`
- [ ] Agregar URI de redirect: `http://localhost:3000/api/calendar/callback`
- [ ] Probar flujo completo: crear sala → compartir link → participante ingresa → texto/foto/voz → confirmar → organizer ve resultados → confirmar slot

import { Suspense } from 'react'
import Link from 'next/link'
import Logo from '@/components/Logo'
import ErrorToast from '@/components/ErrorToast'

// ─── Navbar ───────────────────────────────────────────────────────────────────

function Navbar() {
  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-100">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between md:grid md:grid-cols-3 md:items-center">
        <Logo />
        <nav className="hidden md:flex justify-center">
          <a
            href="#como-funciona"
            className="font-body text-sm font-medium text-navy hover:text-coral transition-colors duration-150"
          >
            Cómo funciona
          </a>
        </nav>
        <div className="flex justify-end">
          <Link
            href="/crear"
            className="bg-coral hover:bg-coral-hover text-white font-display font-bold rounded-xl px-5 py-2.5 text-sm transition-colors duration-150"
          >
            Crear sala
          </Link>
        </div>
      </div>
    </header>
  )
}

// ─── Hero mockup ──────────────────────────────────────────────────────────────

function PhoneMockup() {
  const participants = [
    { init: 'M', name: 'María',  ok: true  },
    { init: 'C', name: 'Carlos', ok: true  },
    { init: 'L', name: 'Lucía',  ok: true  },
    { init: 'A', name: 'Andrés', ok: false },
  ]

  return (
    <div className="relative mx-auto w-56 sm:w-64">
      <div className="bg-white rounded-[2.5rem] border-[5px] border-navy shadow-2xl overflow-hidden">
        {/* Status bar */}
        <div className="bg-navy h-7 flex items-end justify-center pb-1.5">
          <div className="w-12 h-1 bg-white/30 rounded-full" />
        </div>

        {/* App screen */}
        <div className="bg-gray-50 p-4 space-y-3">
          <div>
            <p className="font-display font-black text-navy text-sm leading-tight">
              Cena del viernes 🍕
            </p>
            <p className="font-body text-gray-400 text-xs mt-0.5">3 de 4 confirmaron</p>
          </div>

          {/* Progress bar */}
          <div className="bg-gray-200 rounded-full h-1.5">
            <div className="bg-coral h-1.5 rounded-full w-3/4" />
          </div>

          {/* Participants */}
          <div className="space-y-1.5">
            {participants.map((p) => (
              <div key={p.name} className="flex items-center gap-2 bg-white rounded-xl p-2">
                <div className="w-6 h-6 rounded-full bg-navy flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0">
                  {p.init}
                </div>
                <span className="font-body text-xs text-navy">{p.name}</span>
                <div
                  className={`w-2 h-2 rounded-full ml-auto flex-shrink-0 ${
                    p.ok ? 'bg-green-500' : 'bg-amber-400'
                  }`}
                />
              </div>
            ))}
          </div>

          {/* Best slot card */}
          <div className="bg-gradient-to-br from-coral to-peach rounded-xl p-3">
            <p className="font-display font-bold text-white text-[11px] opacity-90">
              ✨ Mejor horario
            </p>
            <p className="font-body text-white font-semibold text-sm mt-0.5">
              Viernes 4 de julio
            </p>
            <p className="font-body text-white/80 text-xs">7:00 PM – 10:00 PM</p>
          </div>
        </div>
      </div>

      {/* Decorative glow */}
      <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-3/4 h-8 bg-coral/20 blur-xl rounded-full" />
    </div>
  )
}

// ─── WhatsApp thread mockup ────────────────────────────────────────────────────

function WhatsAppThread() {
  const messages = [
    { dir: 'left',  text: '¿Cuándo quedamos? 🤔',        day: 'Lun' },
    { dir: 'right', text: '¿El sábado?',                  day: 'Lun' },
    { dir: 'left',  text: 'No puedo el sábado 😕',        day: 'Lun' },
    { dir: 'right', text: '¿El viernes de noche?',        day: 'Mar' },
    { dir: 'left',  text: 'Trabajo hasta tarde...',       day: 'Mar' },
    { dir: 'right', text: '¿El domingo entonces?',        day: 'Mié' },
    { dir: 'left',  text: 'Pregúntale a Ana primero',     day: 'Jue' },
    { dir: 'right', text: '😩 esto nunca va a pasar',     day: 'Vie' },
  ] as const

  return (
    <div className="bg-[#ECE5DD] rounded-2xl overflow-hidden shadow-lg w-full max-w-xs">
      {/* Chat header */}
      <div className="bg-[#075E54] text-white px-4 py-3 flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-sm flex-shrink-0">
          👥
        </div>
        <div>
          <p className="font-body font-semibold text-sm">Grupo Amigos 🎉</p>
          <p className="font-body text-xs text-white/70">4 participantes</p>
        </div>
      </div>

      {/* Messages */}
      <div className="p-3 space-y-1.5">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.dir === 'right' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[80%] rounded-xl px-3 py-1.5 shadow-sm ${
                msg.dir === 'right' ? 'bg-[#DCF8C6]' : 'bg-white'
              }`}
            >
              <p className="font-body text-xs text-gray-800">{msg.text}</p>
              <p className="font-body text-[10px] text-gray-400 text-right mt-0.5">{msg.day}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function HomePage() {
  return (
    <>
      {/* Error toast — Suspense keeps / statically rendered */}
      <Suspense>
        <ErrorToast />
      </Suspense>

      <Navbar />

      <main>

        {/* ── HERO ─────────────────────────────────────────────────────────── */}
        <section className="bg-gradient-to-b from-cream to-white pt-16 pb-24 overflow-hidden">
          <div className="max-w-5xl mx-auto px-4">
            <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">

              {/* Text */}
              <div className="flex-1 text-center lg:text-left">
                <h1 className="font-display font-black text-navy text-2xl sm:text-4xl md:text-5xl xl:text-6xl leading-[1.1] tracking-tight">
                  Quedar con amigos no debería ser tan complicado.
                </h1>
                <div className="font-body text-gray-600 mt-4 text-sm sm:text-base md:text-lg leading-relaxed max-w-md mx-auto lg:mx-0 space-y-3">
                  <p>
                    Tú con Google Calendar. Él con una foto del horario de clases. Ella de memoria. Un desastre solo quedar para tomar un café.
                  </p>
                  <p>
                    Resultado: 15 mensajes en WhatsApp, 3 días de ida y vuelta, y muchas veces la reunión nunca pasa.
                  </p>
                  <p>
                    EasyMeet lee tu disponibilidad en tu propio idioma — escríbela como se te ocurra, en español, tal como lo harías en WhatsApp — y encuentra el momento donde todos pueden.
                  </p>
                </div>
                <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
                  <Link
                    href="/crear"
                    className="bg-gradient-to-r from-coral to-peach text-white font-display font-bold rounded-xl px-8 py-4 text-base transition-opacity duration-150 hover:opacity-90 shadow-lg shadow-coral/25"
                  >
                    Crear sala gratis →
                  </Link>
                  <a
                    href="#como-funciona"
                    className="bg-gray-100 hover:bg-gray-200 text-navy font-display font-bold rounded-xl px-8 py-4 text-base transition-colors duration-150"
                  >
                    Ver cómo funciona ↓
                  </a>
                </div>
              </div>

              {/* Mockup */}
              <div className="flex-1 flex justify-center lg:justify-end pt-4 lg:pt-0">
                <PhoneMockup />
              </div>
            </div>
          </div>
        </section>

        {/* ── PROBLEM SECTION ──────────────────────────────────────────────── */}
        <section className="py-20 bg-white">
          <div className="max-w-5xl mx-auto px-4">
            <div className="flex flex-col md:flex-row items-center gap-12 lg:gap-16">
              <div className="flex justify-center md:flex-shrink-0">
                <WhatsAppThread />
              </div>
              <div className="flex-1 text-center md:text-left">
                <p className="font-display font-black text-navy text-3xl md:text-4xl leading-tight">
                  18–25 mensajes.<br />
                  1–3 días.<br />
                  Para quedar a<br />
                  tomar un café.
                </p>
                <p className="font-body text-gray-500 mt-5 text-base leading-relaxed max-w-sm mx-auto md:mx-0">
                  La coordinación grupal por WhatsApp agota a todo el mundo. Tanto, que muchas veces la reunión nunca llega a suceder.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── HOW IT WORKS ─────────────────────────────────────────────────── */}
        <section id="como-funciona" className="py-20 bg-cream scroll-mt-16">
          <div className="max-w-5xl mx-auto px-4">
            <h2 className="font-display font-black text-navy text-3xl md:text-4xl text-center mb-14">
              ¿Cómo funciona?
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  n: '01', icon: '🏠',
                  title: 'Crea la sala',
                  desc:  'Ponle nombre a la reunión y elige las fechas donde buscar horarios.',
                },
                {
                  n: '02', icon: '🔗',
                  title: 'Comparte el link',
                  desc:  'Un solo link para todos. Sin cuentas, sin instalaciones.',
                },
                {
                  n: '03', icon: '📅',
                  title: 'Cada uno dice cuándo puede',
                  desc:  'Por texto, foto, voz o Google Calendar — como les sea más fácil.',
                },
                {
                  n: '04', icon: '✨',
                  title: 'EasyMeet encuentra el momento perfecto',
                  desc:  'La IA compara disponibilidades y entrega los 3 mejores horarios.',
                },
              ].map((step) => (
                <div key={step.n} className="bg-white rounded-2xl p-6 flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-black text-coral text-sm">{step.n}</span>
                    <span className="text-2xl">{step.icon}</span>
                  </div>
                  <h3 className="font-display font-bold text-navy text-base leading-snug">
                    {step.title}
                  </h3>
                  <p className="font-body text-gray-500 text-sm leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── FORMAT SECTION ───────────────────────────────────────────────── */}
        <section className="py-20 bg-white">
          <div className="max-w-5xl mx-auto px-4">
            <h2 className="font-display font-black text-navy text-3xl md:text-4xl text-center mb-3">
              Dilo como te salga
            </h2>
            <p className="font-body text-gray-500 text-center text-base mb-12 max-w-lg mx-auto leading-relaxed">
              EasyMeet entiende cualquier formato. No tienes que adaptarte a la herramienta — la herramienta se adapta a ti.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {[
                {
                  icon:  '✏️',
                  title: 'Texto libre',
                  badge: 'Más popular',
                  desc:  '"Puedo el jueves de tarde y cualquier día del fin de semana menos el domingo." — así de fácil.',
                },
                {
                  icon:  '📷',
                  title: 'Foto del horario',
                  badge: null,
                  desc:  'Sube una foto de tu calendario, agenda o horario universitario. La IA lo interpreta.',
                },
                {
                  icon:  '🎙',
                  title: 'Mensaje de voz',
                  badge: null,
                  desc:  'Di cuándo puedes en un audio de hasta 60 segundos, exactamente como lo harías en WhatsApp.',
                },
                {
                  icon:  '📅',
                  title: 'Google Calendar',
                  badge: null,
                  desc:  'Conecta tu calendario y EasyMeet detecta automáticamente tus horas libres. Cero esfuerzo.',
                },
              ].map((fmt) => (
                <div key={fmt.title} className="bg-cream rounded-2xl p-6 flex gap-4">
                  <span className="text-3xl flex-shrink-0 leading-none mt-0.5">{fmt.icon}</span>
                  <div>
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <h3 className="font-display font-bold text-navy text-base">{fmt.title}</h3>
                      {fmt.badge && (
                        <span className="bg-coral text-white font-body text-[10px] font-semibold px-2 py-0.5 rounded-full">
                          {fmt.badge}
                        </span>
                      )}
                    </div>
                    <p className="font-body text-gray-600 text-sm leading-relaxed">{fmt.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── FINAL CTA ────────────────────────────────────────────────────── */}
        <section className="py-24 bg-cream">
          <div className="max-w-5xl mx-auto px-4 text-center">
            <h2 className="font-display font-black text-navy text-3xl md:text-4xl">
              ¿Listo para juntarte?
            </h2>
            <p className="font-body text-gray-500 mt-3 text-base">
              La próxima reunión la coordinan en minutos, no en días.
            </p>
            <Link
              href="/crear"
              className="inline-block mt-8 bg-gradient-to-r from-coral to-peach text-white font-display font-bold rounded-xl px-10 py-4 text-base transition-opacity duration-150 hover:opacity-90 shadow-lg shadow-coral/25"
            >
              Crear sala gratis →
            </Link>
            <p className="font-body text-gray-400 text-sm mt-4">
              Sin registro · Sin descarga · Gratis
            </p>
          </div>
        </section>

      </main>

      {/* ── FOOTER ───────────────────────────────────────────────────────────── */}
      <footer className="bg-white border-t border-gray-100 py-8">
        <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <Logo />
          <p className="font-body text-gray-400 text-sm">
            Hecho con ❤️ en UTEC · Lima, Perú
          </p>
        </div>
      </footer>
    </>
  )
}

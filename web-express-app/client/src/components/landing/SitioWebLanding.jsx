import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import {
  ArrowRight, Check, CheckCircle2, ChevronDown, Globe, Server, LayoutGrid, Mail,
  MessageSquareText, MapPin, Smartphone, Search, Palette, FileText, Code2,
  ShoppingCart, Store, ExternalLink,
} from 'lucide-react'
import { trackEvent } from '../../lib/analytics'
import { DARK_FP, LIGHT_FP } from './palette'
import { CARBON, CARBON_PANEL, BLANCO_CALIDO, BLANCO_CALIDO_PANEL, AZUL_CONEXION } from '../../theme/brand'
import { useTheme } from '../../theme/ThemeContext'
import ThemeToggle from '../../theme/ThemeToggle'
import ThemeLogo from '../../theme/ThemeLogo'
import './sitio-web-dark.css'

// navy/navy2/violet/violetD/cyan/white/border son literales: viven dentro de
// componentes autocontenidos (tarjetas, botones) que nunca cambian de fondo
// según el tema. ink/black/gray/grayLt/light/panel SÍ cambian — son texto y
// superficies que están directamente sobre el fondo de la página.
export const DARK_T = {
  navy:   CARBON,
  navy2:  CARBON,
  violet: AZUL_CONEXION,
  violetD:AZUL_CONEXION,
  cyan:   AZUL_CONEXION,
  white:  '#FFFFFF',
  black:  '#f5f5fa',
  ink:    '#f5f5fa',
  gray:   '#9a9ab0',
  grayLt: '#75758c',
  light:  CARBON,
  panel:  CARBON_PANEL,
  border: 'rgba(255,255,255,0.09)',
}
export const LIGHT_T = {
  navy:   CARBON,
  navy2:  CARBON,
  violet: AZUL_CONEXION,
  violetD:AZUL_CONEXION,
  cyan:   AZUL_CONEXION,
  white:  '#FFFFFF',
  black:  '#14141f',
  ink:    '#14141f',
  gray:   '#5c5c72',
  grayLt: '#6b6b80',
  light:  BLANCO_CALIDO,
  panel:  BLANCO_CALIDO_PANEL,
  border: 'rgba(15,23,42,0.10)',
}

export const WA_BASE = 'https://wa.me/56932930812?text='
export const PRICE_SITE     = 99990
export const PRICE_STORE    = 150000
export const SECTIONS_INCLUDED    = 5
export const PRICE_EXTRA_SECTION  = 9990

// Pixel de Meta dedicado a la campaña "Tu Sitio Web Profesional" — el pixel
// general del sitio ya carga en index.html (init + PageView en la carga
// inicial). Este segundo pixel se inicializa al entrar a /sitio-web, tal
// como indica el instalador de Meta, para quedar reconocido como instalado
// de forma estándar y recibir los mismos eventos (PageView, Lead, Purchase).
export const META_PIXEL_SITIO_WEB = '1383902153896953'
// The static HTML for each /sitio-web page already runs fbq('init', ...) +
// fbq('track','PageView') synchronously, before React even mounts (that's
// what makes Meta's raw-HTML installation checker detect it — see
// generate-seo-html.cjs). Calling fbq('init', ...) again here would just log
// a harmless "Duplicate Pixel ID" warning, and firing PageView again would
// double-count the very first view. This flag skips exactly that first call
// per page load and fires normally on every SPA-internal navigation after.
let metaPixelSitioWebFirstViewHandled = false

export const pxPageView = () => {
  if (typeof fbq === 'undefined') return
  if (!metaPixelSitioWebFirstViewHandled) {
    metaPixelSitioWebFirstViewHandled = true
    return
  }
  fbq('track', 'PageView')
}
// eventId (orderId) lets Meta dedupe this browser event against the matching
// server-side Conversions API call for the same event_name + event_id.
export const px = (event, params, eventId) => {
  if (typeof fbq === 'undefined') return
  if (eventId) fbq('track', event, params, { eventID: eventId })
  else fbq('track', event, params)
}
export const ga = (event, params) => { if (typeof gtag !== 'undefined') gtag('event', event, params) }
export const fmt = n => n.toLocaleString('es-CL')

export const WaIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={{ flexShrink: 0 }}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
  </svg>
)

const CHECKS_HERO = [
  'Dominio .CL por 1 año', 'Hosting por 1 año', 'Hasta 5 secciones',
  'WhatsApp integrado', '3 correos corporativos', 'Indexación en Google',
]

const INCLUYE = [
  { icon: Globe,            title: 'Dominio .CL',            sub: '1 año incluido' },
  { icon: Server,           title: 'Hosting',                 sub: '1 año incluido' },
  { icon: LayoutGrid,       title: 'Hasta 5 secciones',        sub: '' },
  { icon: Mail,             title: '3 correos corporativos',   sub: '' },
  { icon: MessageSquareText,title: 'Formulario de contacto',   sub: '' },
  { icon: WaIcon,           title: 'Botón WhatsApp',           sub: '' },
  { icon: MapPin,           title: 'Google Maps',              sub: '' },
  { icon: Smartphone,       title: 'Diseño responsive',        sub: '' },
  { icon: Search,           title: 'Indexación en Google',     sub: '' },
  { icon: Palette,          title: 'Diseño personalizado',      sub: '' },
  { icon: FileText,         title: 'Sitio facturable',          sub: '' },
]

const PROBLEMA_BENEFICIOS = [
  'Mayor presencia profesional.',
  'Información disponible las 24 horas.',
  'Un espacio propio para mostrar productos o servicios.',
  'Mayor confianza.',
  'Posibilidad de aparecer en Google.',
  'Contacto directo mediante WhatsApp.',
  'Ubicación mediante Google Maps.',
]

const PASOS = [
  { n: '1', t: 'Completa el formulario', d: 'Cuéntanos sobre tu negocio, qué servicios ofreces, tus datos de contacto y qué quieres mostrar.' },
  { n: '2', t: 'Nosotros diseñamos',     d: 'Nuestro equipo organiza tu información y desarrolla una página web adaptada a tu negocio.' },
  { n: '3', t: 'Revisamos y publicamos', d: 'Revisamos el proyecto contigo y dejamos tu sitio publicado en internet.' },
]

const FAQS = [
  { q: '¿Cuál es el precio?', a: 'El sitio web profesional cuesta $99.990 + IVA ($118.988 con IVA incluido), con dominio .CL y hosting por 1 año incluidos. Es un único valor, sin modalidades ni cobros ocultos.' },
  { q: '¿Cuánto debo pagar para comenzar?', a: 'Solo el 50% del valor total como abono para iniciar tu proyecto. El 50% restante se paga al finalizar el sitio web.' },
  { q: '¿Cuánto demora mi sitio web?', a: 'El plazo depende de cada proyecto y de la rapidez con que nos entregues tu información. Antes de comenzar te confirmamos un plazo estimado por escrito, y nos comprometemos a cumplirlo.' },
  { q: '¿El dominio está incluido?', a: 'Sí. Incluye un dominio .CL durante el primer año.' },
  { q: '¿El hosting está incluido?', a: 'Sí. El hosting está incluido durante el primer año.' },
  { q: '¿Cuántas correcciones incluye?', a: 'Incluye hasta 3 rondas de correcciones sobre el diseño. Los cambios posteriores se cotizan aparte.' },
  { q: '¿Qué pago después del primer año?', a: 'La renovación anual cuesta $79.990 + IVA e incluye dominio .CL, hosting, respaldos y cambios menores de texto e imágenes. Es opcional: te avisamos antes del vencimiento para que decidas.' },
  { q: '¿Cuántas secciones puede tener mi sitio?', a: 'El servicio incluye hasta 5 secciones.' },
  { q: '¿Funcionará correctamente en celulares?', a: 'Sí. El sitio será diseñado para visualizarse correctamente en celulares, tablets y computadores.' },
  { q: '¿Puedo conectar mi WhatsApp?', a: 'Sí. Incluye un botón directo a WhatsApp.' },
  { q: '¿Mi página aparecerá en Google?', a: 'El sitio será configurado e indexado para que Google pueda reconocerlo. El posicionamiento en resultados dependerá posteriormente de múltiples factores y del trabajo SEO realizado.' },
  { q: '¿Puedo utilizar mi propio dominio?', a: 'Sí. Si ya tienes dominio puedes indicarlo durante la contratación.' },
  { q: '¿Necesito saber programación?', a: 'No. Nuestro equipo realiza la implementación.' },
  { q: '¿Puedo vender productos?', a: 'Sí. Puedes agregar el módulo de tienda online por $150.000 + IVA adicionales.' },
  { q: '¿Qué incluye la tienda online?', a: 'Incluye carro de compras, catálogo, carga inicial de hasta 25 productos e integración con Mercado Pago.' },
  { q: '¿Qué pasa si tengo más de 25 productos?', a: 'El adicional incluye la carga inicial de hasta 25 productos. Si necesitas cargar una cantidad mayor, podemos cotizar la carga adicional.' },
  { q: '¿Mercado Pago está incluido?', a: 'Sí. La integración y configuración inicial de Mercado Pago está incluida en el adicional de tienda online. El comercio debe disponer de su propia cuenta de Mercado Pago.' },
]

function Section({ children, style }) {
  return <section style={{ padding: '80px 20px', ...style }}>{children}</section>
}

function useReveal() {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') { setSeen(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold: 0.25 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return [ref, seen]
}

function Reveal({ children, style }) {
  const [ref, seen] = useReveal()
  return <div ref={ref} className={`swl-reveal ${seen ? 'in' : ''}`} style={style}>{children}</div>
}

function CountUp({ to, suffix = '', active }) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!active) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setV(to); return }
    let raf; const t0 = performance.now(), dur = 1400
    const tick = t => {
      const p = Math.min((t - t0) / dur, 1)
      setV(Math.round(to * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active, to])
  return <span className="swl-count">{v}{suffix}</span>
}

const trackGlow = e => {
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
}

function ConfianzaStat() {
  const [ref, seen] = useReveal()
  const { theme } = useTheme()
  const FP = theme === 'light' ? LIGHT_FP : DARK_FP
  return (
    <div ref={ref} style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(2rem,4vw,3rem)', fontWeight: 800, color: FP.blueD, marginBottom: 10 }}>
      +<CountUp to={60} active={seen} /> proyectos web entregados
    </div>
  )
}

export default function SitioWebLanding() {
  const [openFaq, setOpenFaq] = useState(null)
  const { theme } = useTheme()
  const FP = theme === 'light' ? LIGHT_FP : DARK_FP

  useEffect(() => { pxPageView() }, [])

  const WA_ONLINE   = `${WA_BASE}${encodeURIComponent('Hola, quiero crear mi sitio web. Vi la oferta de $99.990 + IVA.')}`
  const WA_ASISTIDA = `${WA_BASE}${encodeURIComponent('Hola, tengo dudas sobre el sitio web de $99.990 + IVA.')}`
  const WA_TIENDA   = `${WA_BASE}${encodeURIComponent('Hola, me interesa mi sitio web con tienda online (+$150.000 + IVA).')}`

  const trackLead = (name, wa = false) => {
    px('Lead', { content_name: name }); ga('generate_lead', { item_name: name })
    trackEvent('lead_click', { label: name })
    if (wa) { px('Contact'); ga('contact', { method: 'whatsapp' }) }
  }

  const serviceJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    serviceType: 'Diseño y desarrollo de sitio web',
    name: 'Sitio Web Profesional AgenciaSI',
    description: 'Página web profesional para Pymes y profesionales: dominio .CL y hosting por 1 año, hasta 5 secciones, WhatsApp, Google Maps e indexación en Google.',
    provider: {
      '@type': 'Organization',
      name: 'AgenciaSI',
      url: 'https://agenciasi.cl',
    },
    areaServed: { '@type': 'Country', name: 'Chile' },
    offers: { '@type': 'Offer', price: PRICE_SITE, priceCurrency: 'CLP', url: 'https://agenciasi.cl/sitio-web/', availability: 'https://schema.org/InStock' },
  }

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map(f => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  }

  return (
    <div className="swl" data-theme={theme} style={{ fontFamily: 'var(--font-heading)', background: FP.cream, color: FP.text, overflowX: 'hidden' }}>
      <Helmet>
        <title>Tu Sitio Web Profesional por $99.990 + IVA | AgenciaSI</title>
        <meta name="description" content="Página web profesional, diseñada para tu negocio: dominio .CL y hosting por 1 año, hasta 5 secciones, WhatsApp, Google Maps e indexación en Google. Contrata online por $99.990 + IVA." />
        <link rel="canonical" href="https://agenciasi.cl/sitio-web" />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content="Tu Sitio Web Profesional por $99.990 + IVA | AgenciaSI" />
        <meta property="og:description" content="Dominio + hosting por 1 año, hasta 5 secciones, WhatsApp y Google Maps incluidos. Contrata tu página web online." />
        <meta property="og:url" content="https://agenciasi.cl/sitio-web" />
        <script type="application/ld+json">{JSON.stringify(serviceJsonLd)}</script>
        <script type="application/ld+json">{JSON.stringify(faqJsonLd)}</script>
      </Helmet>

      <style>{`
        @keyframes swl-pulse { 0%,100%{opacity:1} 50%{opacity:.55} }
        .swl-card { transition: transform .25s ease, box-shadow .25s ease; }
        .swl-card:hover { transform: translateY(-4px); }
        .swl-faq-btn { cursor:pointer; }
        @media(max-width:900px) { .swl-hero-grid{grid-template-columns:1fr!important;text-align:center;} .swl-two-cards{grid-template-columns:1fr!important;} }
        @media(max-width:640px) { .swl-incluye-grid{grid-template-columns:repeat(2,1fr)!important;} }
        .swl-sticky { display:none; }
        @media(max-width:760px) {
          .swl-sticky { display:flex!important; }
          body { padding-bottom: 68px; }
        }
      `}</style>

      {/* NAV */}
      <nav className="swl-nav" style={{ position: 'sticky', top: 0, zIndex: 50 }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 20px', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}>
            <ThemeLogo style={{ height: 28, width: 'auto' }} />
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ThemeToggle style={{ color: FP.grayTx }} />
            <a href={WA_ONLINE} target="_blank" rel="noopener noreferrer" onClick={() => trackLead('Nav CTA', true)}
              style={{ background: FP.blue, color: '#FFFFFF', fontWeight: 800, fontSize: 13, padding: '9px 18px', borderRadius: 30, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6 }}>
              $99.990 + IVA <ArrowRight size={13} />
            </a>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="swl-aurora-wrap" style={{ background: FP.cream, padding: '46px 20px 40px', position: 'relative', overflow: 'hidden' }}>
        <div className="swl-grid-bg" aria-hidden="true" />
        <div className="swl-aurora a1" aria-hidden="true" />
        <div className="swl-aurora a2" aria-hidden="true" />

        <div style={{ maxWidth: 760, margin: '0 auto', textAlign: 'center', position: 'relative' }}>
          <div className="swl-rise d1" style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 22 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: FP.blueD, background: FP.tint, border: `1px solid ${FP.border}`, padding: '6px 14px', borderRadius: 30 }}>Para Pymes y Profesionales</span>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#FFFFFF', background: FP.blue, padding: '6px 14px', borderRadius: 30 }}>+60 proyectos web entregados</span>
          </div>

          <h1 className="swl-rise d2" style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(2rem, 5.5vw, 3.4rem)', fontWeight: 700, color: FP.blueD, lineHeight: 1.12, marginBottom: 18 }}>
            Tu Sitio Web Profesional por{' '}
            <span style={{ color: FP.text }}>$99.990 + IVA</span>
          </h1>

          <p className="swl-rise d3" style={{ fontSize: 'clamp(15px,2vw,18px)', color: FP.grayTx, lineHeight: 1.7, maxWidth: 560, margin: '0 auto 28px' }}>
            Obtén una página web profesional, diseñada para tu negocio y lista para comenzar a recibir clientes.
          </p>

          <div className="swl-rise d4" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, marginBottom: 28 }}>
            <Link to="/sitio-web/formulario" onClick={() => trackLead('Hero CTA Online')} className="swl-cta-primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: FP.blue, color: '#FFFFFF', fontWeight: 800, fontSize: 17, padding: '18px 38px', borderRadius: 14, textDecoration: 'none', boxShadow: `0 12px 30px ${FP.blue}45` }}>
              Crear mi sitio por $99.990 + IVA <ArrowRight size={18} />
            </Link>
            <span style={{ fontSize: 12, color: FP.grayTx }}>Solo pagas el 50% de abono para comenzar.</span>
          </div>

          <div className="swl-rise d5" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 20 }}>
            {CHECKS_HERO.map(c => (
              <span key={c} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: FP.tint, border: `1px solid ${FP.border}`, borderRadius: 20, padding: '7px 13px', fontSize: 12.5, fontWeight: 600, color: FP.text, whiteSpace: 'nowrap' }}>
                <Check size={13} color={FP.blue} style={{ flexShrink: 0 }} /> {c}
              </span>
            ))}
          </div>

          <div className="swl-rise d6" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <a href={WA_ASISTIDA} target="_blank" rel="noopener noreferrer" onClick={() => trackLead('Hero CTA WhatsApp', true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 9, color: FP.text, fontSize: 13, fontWeight: 700, textDecoration: 'none', border: `1px solid #25D36655`, padding: '10px 20px 10px 12px', borderRadius: 30, background: FP.tint, whiteSpace: 'nowrap' }}>
              <span style={{ width: 24, height: 24, borderRadius: '50%', background: '#25D366', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <WaIcon size={13} />
              </span>
              Tengo dudas, escribir por WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* PRECIO ÚNICO */}
      <Section style={{ background: FP.cream, position: 'relative', paddingTop: 36 }}>
        <div style={{ maxWidth: 560, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 36 }}>
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(1.7rem,3vw,2.4rem)', fontWeight: 800, color: FP.blueD, marginBottom: 12 }}>
              Un solo precio, todo incluido
            </h2>
            <p style={{ fontSize: 15, color: FP.grayTx, maxWidth: 480, margin: '0 auto 18px' }}>
              Completa nuestro formulario guiado con la información de tu negocio y nosotros nos encargamos del resto.
            </p>
          </div>

          <div className="swl-card swl-price-card" style={{ background: FP.blue, borderRadius: 24, padding: '36px 32px', position: 'relative', border: '2px solid rgba(255,255,255,.35)' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,.65)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10 }}>Sitio web profesional</div>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: 44, fontWeight: 800, color: '#FFFFFF', marginBottom: 20 }}>$99.990 <span style={{ fontSize: 18, color: 'rgba(255,255,255,.55)', fontWeight: 500 }}>+ IVA</span></div>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,.75)', margin: '-8px 0 20px', lineHeight: 1.7 }}>Precio final con IVA: <strong style={{ color: '#FFFFFF' }}>${fmt(Math.round(PRICE_SITE * 1.19))}</strong> · Abono hoy: <strong style={{ color: '#FFFFFF' }}>${fmt(Math.round(PRICE_SITE * 1.19 / 2))}</strong> · Saldo al entregar: <strong style={{ color: '#FFFFFF' }}>${fmt(Math.round(PRICE_SITE * 1.19 / 2))}</strong></p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28 }}>
              {['Solo pagas el 50% de abono para comenzar', 'Proceso simple y guiado', 'Puedes adjuntar logo y fotografías', 'No necesitas conocimientos técnicos', 'Hasta 3 rondas de correcciones', 'Renovación opcional desde el segundo año: $79.990 + IVA al año'].map(t => (
                <div key={t} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, color: 'rgba(255,255,255,.88)' }}>
                  <Check size={15} color="#FFFFFF" style={{ flexShrink: 0, marginTop: 2 }} /> {t}
                </div>
              ))}
            </div>
            <Link to="/sitio-web/formulario" onClick={() => trackLead('Card CTA Online')}
              style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, background: '#FFFFFF', color: FP.blue, fontWeight: 800, fontSize: 15, padding: '15px', borderRadius: 12, textDecoration: 'none' }}>
              Comenzar mi página web <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </Section>

      {/* TODO LO QUE INCLUYE */}
      <Section style={{ background: FP.panel, position: 'relative' }}>
        <Reveal style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 44 }}>
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(1.7rem,3vw,2.4rem)', fontWeight: 800, color: FP.blueD }}>
              Todo lo que incluye tu sitio web
            </h2>
          </div>
          <div className="swl-incluye-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
            {INCLUYE.map(({ icon: Icon, title, sub }) => (
              <div key={title} className="swl-card swl-glowcard" onMouseMove={trackGlow} style={{ border: `1px solid ${FP.border}`, borderRadius: 16, padding: '22px 18px', textAlign: 'center' }}>
                <div style={{ width: 42, height: 42, borderRadius: 12, background: `${FP.blue}12`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                  <Icon size={20} color={FP.blue} />
                </div>
                <div style={{ fontWeight: 700, fontSize: 13, color: FP.blueD }}>{title}</div>
                {sub && <div style={{ fontSize: 11, color: '#22c55e', fontWeight: 600, marginTop: 3 }}>{sub}</div>}
              </div>
            ))}
            <div className="swl-card" style={{ background: FP.blue, borderRadius: 16, padding: '22px 18px', textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: 13, color: '#FFFFFF' }}>Compatible con</div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,.85)', fontWeight: 700, marginTop: 3 }}>Móviles · Tablets · PC</div>
            </div>
          </div>
        </Reveal>
      </Section>

      {/* PROBLEMA / SOLUCIÓN */}
      <Section style={{ background: FP.cream, position: 'relative', overflow: 'hidden' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', textAlign: 'center', position: 'relative' }}>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(1.6rem,3vw,2.3rem)', fontWeight: 800, color: FP.blueD, marginBottom: 20, lineHeight: 1.2 }}>
            Tu negocio merece algo mejor que depender solamente de Instagram
          </h2>
          <p style={{ fontSize: 15, color: FP.grayTx, lineHeight: 1.8, maxWidth: 640, margin: '0 auto 36px' }}>
            Las redes sociales son importantes, pero tu negocio también necesita un espacio propio donde los clientes puedan conocer tus servicios, encontrarte en Google y contactarte directamente.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 14, textAlign: 'left', maxWidth: 780, margin: '0 auto' }}>
            {PROBLEMA_BENEFICIOS.map(b => (
              <div key={b} className="swl-glowcard" onMouseMove={trackGlow} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, background: FP.panel, border: `1px solid ${FP.border}`, borderRadius: 12, padding: '14px 16px' }}>
                <CheckCircle2 size={16} color={FP.blue} style={{ flexShrink: 0, marginTop: 1 }} />
                <span style={{ fontSize: 13, color: FP.blueD, fontWeight: 500 }}>{b}</span>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* CÓMO FUNCIONA */}
      <Section style={{ background: FP.panel }}>
        <div style={{ maxWidth: 940, margin: '0 auto' }}>
          <h2 style={{ textAlign: 'center', fontFamily: 'var(--font-heading)', fontSize: 'clamp(1.7rem,3vw,2.4rem)', fontWeight: 800, color: FP.blueD, marginBottom: 16 }}>
            Tener tu página web es muy fácil
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 28, marginBottom: 44 }}>
            {PASOS.map(p => (
              <div key={p.n} style={{ textAlign: 'center' }}>
                <div style={{ width: 52, height: 52, borderRadius: '50%', background: FP.blue, color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 20, margin: '0 auto 16px' }}>{p.n}</div>
                <div style={{ fontWeight: 700, fontSize: 16, color: FP.blueD, marginBottom: 8 }}>{p.t}</div>
                <div style={{ fontSize: 13, color: FP.grayTx, lineHeight: 1.7 }}>{p.d}</div>
              </div>
            ))}
          </div>
          <div style={{ textAlign: 'center' }}>
            <Link to="/sitio-web/formulario" onClick={() => trackLead('Como Funciona CTA')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: FP.blue, color: '#FFFFFF', fontWeight: 800, fontSize: 15, padding: '15px 30px', borderRadius: 12, textDecoration: 'none' }}>
              Quiero comenzar por $99.990 + IVA <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </Section>

      {/* UPSELL TIENDA ONLINE */}
      <Section style={{ background: FP.blue }}>
        <div style={{ maxWidth: 880, margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40, alignItems: 'center' }} className="swl-two-cards">
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: 'rgba(255,255,255,.15)', padding: '6px 14px', borderRadius: 30, marginBottom: 18 }}>
              <ShoppingCart size={13} color="#FFFFFF" />
              <span style={{ fontSize: 11, fontWeight: 700, color: '#FFFFFF', letterSpacing: 1 }}>OPCIONAL</span>
            </div>
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(1.6rem,3vw,2.3rem)', fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2, marginBottom: 14 }}>
              ¿También quieres vender por internet?
            </h2>
            <p style={{ fontSize: 15, color: 'rgba(255,255,255,.85)', lineHeight: 1.7, marginBottom: 22 }}>
              Convierte tu página web en una tienda online por <strong style={{ color: '#FFFFFF' }}>$150.000 + IVA</strong> adicionales. Perfecto para negocios que quieren comenzar a vender productos directamente desde su página.
            </p>
            <a href={WA_TIENDA} target="_blank" rel="noopener noreferrer" onClick={() => trackLead('Upsell Tienda CTA', true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#25D366', color: '#FFFFFF', fontWeight: 800, fontSize: 14, padding: '13px 24px', borderRadius: 12, textDecoration: 'none' }}>
              Agregar tienda online <ArrowRight size={15} />
            </a>
          </div>
          <div style={{ background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.25)', borderRadius: 20, padding: '30px 26px', position: 'relative', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <Store size={20} color="#FFFFFF" />
              <span style={{ fontWeight: 800, fontSize: 15, color: '#FFFFFF' }}>Tienda Online</span>
            </div>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: 30, fontWeight: 800, color: '#FFFFFF', marginBottom: 16 }}>+$150.000 <span style={{ fontSize: 14, color: 'rgba(255,255,255,.65)', fontWeight: 500 }}>+ IVA</span></div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {['Carro de compras', 'Carga inicial de hasta 25 productos', 'Catálogo online', 'Mercado Pago integrado', 'Proceso de compra', 'Adaptado a celulares'].map(t => (
                <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'rgba(255,255,255,.88)' }}>
                  <Check size={14} color="#FFFFFF" style={{ flexShrink: 0 }} /> {t}
                </div>
              ))}
            </div>
          </div>
        </div>
      </Section>

      {/* CONFIANZA */}
      <Section style={{ background: FP.panel, textAlign: 'center' }}>
        <ConfianzaStat />
        <p style={{ fontSize: 15, color: FP.grayTx, maxWidth: 480, margin: '0 auto' }}>
          Trabajamos con Pymes, emprendedores y profesionales de diferentes rubros.
        </p>
      </Section>

      {/* FAQ */}
      <Section style={{ background: FP.cream }}>
        <div style={{ maxWidth: 760, margin: '0 auto' }}>
          <h2 style={{ textAlign: 'center', fontFamily: 'var(--font-heading)', fontSize: 'clamp(1.6rem,3vw,2.2rem)', fontWeight: 800, color: FP.blueD, marginBottom: 14 }}>
            Preguntas frecuentes
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {FAQS.map((f, i) => (
              <div key={f.q} className="swl-glowcard" onMouseMove={trackGlow} style={{ background: FP.panel, border: `1px solid ${FP.border}`, borderRadius: 14, overflow: 'hidden' }}>
                <div className="swl-faq-btn" onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', fontWeight: 700, fontSize: 14, color: FP.blueD }}>
                  {f.q}
                  <ChevronDown size={16} color={FP.grayTx} style={{ transform: openFaq === i ? 'rotate(180deg)' : 'none', transition: 'transform .2s', flexShrink: 0, marginLeft: 12 }} />
                </div>
                <div className={`swl-faq-ans ${openFaq === i ? 'open' : ''}`}>
                  <div style={{ padding: openFaq === i ? '0 20px 18px' : '0 20px', fontSize: 13, color: FP.grayTx, lineHeight: 1.7 }}>{f.a}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* CTA FINAL */}
      <Section style={{ background: FP.blue, textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        <div style={{ maxWidth: 560, margin: '0 auto' }}>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(1.8rem,4vw,2.8rem)', fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2, marginBottom: 14 }}>
            Tu negocio puede tener su propia página web
          </h2>
          <p style={{ fontSize: 15, color: 'rgba(255,255,255,.8)', marginBottom: 26 }}>
            Comienza hoy completando nuestro formulario.
          </p>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: 44, fontWeight: 800, color: '#FFFFFF', marginBottom: 6 }}>$99.990 <span style={{ fontSize: 18, color: 'rgba(255,255,255,.55)', fontWeight: 500 }}>+ IVA</span></div>
          <p style={{ fontSize: 12, color: 'rgba(255,255,255,.6)', marginBottom: 30 }}>Dominio + Hosting por 1 año incluidos. Renovación opcional: $79.990 + IVA al año.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center', marginBottom: 18 }}>
            <Link to="/sitio-web/formulario" onClick={() => trackLead('CTA Final Online')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#FFFFFF', color: FP.blue, fontWeight: 800, fontSize: 15, padding: '16px 30px', borderRadius: 12, textDecoration: 'none' }}>
              Crear mi sitio web <ArrowRight size={16} />
            </Link>
            <a href={WA_ASISTIDA} target="_blank" rel="noopener noreferrer" onClick={() => trackLead('CTA Final WhatsApp', true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'transparent', color: '#FFFFFF', fontWeight: 700, fontSize: 14, padding: '16px 24px', borderRadius: 12, textDecoration: 'none', border: '1.5px solid rgba(255,255,255,.35)' }}>
              Tengo dudas, escribir por WhatsApp
            </a>
          </div>
          <p style={{ fontSize: 12, color: 'rgba(255,255,255,.55)' }}>¿Quieres vender online? Agrega carro de compras + Mercado Pago por $150.000 + IVA.</p>
        </div>
      </Section>

      {/* FOOTER */}
      <footer style={{ background: FP.ink, padding: '22px 20px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14 }}>
          <span style={{ fontSize: 12, color: FP.grayTx }}>© 2026 AgenciaSI · Diseño y desarrollo integral</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
            <Link to="/terminos-condiciones" style={{ fontSize: 12, color: FP.grayTx, textDecoration: 'none' }}>Términos y Condiciones</Link>
            <Link to="/politica-privacidad" style={{ fontSize: 12, color: FP.grayTx, textDecoration: 'none' }}>Privacidad</Link>
            <Link to="/" style={{ fontSize: 12, color: FP.grayTx, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 5 }}>
              Inicio <ExternalLink size={11} />
            </Link>
          </div>
        </div>
      </footer>

      {/* STICKY MOBILE BAR */}
      <div className="swl-sticky" style={{ position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 90, background: '#17337A', borderTop: '1px solid rgba(255,255,255,.15)', padding: '10px 14px', alignItems: 'center', justifyContent: 'space-between', gap: 10, boxShadow: '0 -4px 20px rgba(0,0,0,.3)' }}>
        <span style={{ fontSize: 14, fontWeight: 800, color: '#FFFFFF', flexShrink: 0 }}>$99.990 + IVA</span>
        <Link to="/sitio-web/formulario" onClick={() => trackLead('Sticky Bar CTA')}
          style={{ flex: 1, textAlign: 'center', background: '#FFFFFF', color: FP.blue, fontWeight: 800, fontSize: 13, padding: '10px', borderRadius: 10, textDecoration: 'none' }}>
          Crear mi web
        </Link>
        <a href={WA_ASISTIDA} target="_blank" rel="noopener noreferrer" onClick={() => trackLead('Sticky Bar WhatsApp', true)} className="swl-wa-pulse"
          style={{ width: 38, height: 38, borderRadius: '50%', background: '#25D366', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <WaIcon size={17} />
        </a>
      </div>
    </div>
  )
}

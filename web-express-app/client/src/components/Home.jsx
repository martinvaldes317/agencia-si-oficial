import { useState, useEffect, useCallback, useRef } from 'react'
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3'
import { Link, useSearchParams } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { Menu, X, ArrowRight, ArrowUpRight, CheckCircle2 } from 'lucide-react'
import './home.css'
import { trackEvent } from '../lib/analytics'

const WA = 'https://wa.me/56932930812?text=Hola%2C%20me%20interesa%20saber%20m%C3%A1s%20sobre%20sus%20servicios'

// ── Datos ─────────────────────────────────────────────────────────────────────
const NAV_LINKS = [
    { label: 'Proyectos', id: 'cases' },
    { label: 'Servicios', id: 'services' },
    { label: 'Cómo trabajamos', id: 'methodology' },
]

// Capturas en /public/proyectos (1280x800, webp)
const PROJECTS = [
    { name: 'Consonancia', img: 'consonancia', url: 'https://consonancia.cl', tag: 'Software para psicólogos', desc: 'Reserva de horas online y manejo de historiales clínicos para un centro de psicología.' },
    { name: 'Espacio CEA', img: 'cea', url: 'https://espaciocea.com', tag: 'Plataforma web', desc: 'Capacitaciones y acceso para usuarios de un centro de intervención virtual en Análisis Aplicado de la Conducta.' },
    { name: 'MOVERSER', img: 'moverser', url: 'https://moverserstudio.com', tag: 'Membresía online', desc: 'Biblioteca de clases de Pilates, movilidad, flexibilidad y danza, con acceso ilimitado por suscripción.' },
    { name: 'NowPOS', img: 'nowpos', url: 'https://nowpos.cl', tag: 'Sistema de caja', desc: 'Punto de venta para almacenes y minimarkets: código de barras, inventario, cierre de caja y modo offline.' },
    { name: 'Publicidad Talca', img: 'talca', url: 'https://publicidadtalca.cl', tag: 'Catálogo comercial', desc: 'Catálogo de merchandising y publicidad para empresas de todo Chile.' },
    { name: 'CFT Araucanía', img: 'cft', url: 'https://cftaraucania.cl', tag: 'Sitio institucional', desc: 'Proyecto educativo, apoyo al estudiante y transparencia activa de un centro de formación técnica.' },
]
const PORTADA = ['Consonancia', 'MOVERSER', 'NowPOS'].map(n => PROJECTS.find(p => p.name === n))

const SERVICES = [
    { title: 'Sistemas de gestión', desc: 'Inventario, historiales, caja y reportes en un sistema hecho para cómo trabaja tu equipo.', to: '/servicios/sistemas-de-gestion' },
    { title: 'Automatización de procesos', desc: 'Conectamos tus herramientas para que confirmaciones, pedidos y reportes dejen de hacerse a mano.', to: '/servicios/automatizacion-de-procesos' },
    { title: 'Plataformas y tiendas online', desc: 'Ventas, cursos o membresías, con usuarios y pagos en línea.', to: '/servicios/plataformas' },
    { title: 'Sitios web', desc: 'Un sitio profesional de precio fijo, con dominio .CL y hosting por un año.', to: '/sitio-web' },
]

const STEPS = [
    { title: 'Diagnóstico', desc: 'Entendemos tu operación y qué conviene resolver primero.' },
    { title: 'Diseño', desc: 'Ves y apruebas las pantallas antes de que programemos.' },
    { title: 'Desarrollo', desc: 'Construimos con código propio y te mostramos avances.' },
    { title: 'Pruebas', desc: 'Revisamos las tareas principales y corregimos contigo.' },
    { title: 'Lanzamiento', desc: 'Publicamos y te acompañamos después de la entrega.' },
]

const LOGOS = [
    ['pacifico-salud.webp', 'Pacífico Salud'], ['hiiaka-dental.webp', 'Hiiaka Dental'], ['espacio-cea.svg', 'Espacio CEA'],
    ['centro-kinesico.webp', 'Centro Kinésico Las Rastras'], ['ambulancias-pacifico.webp', 'Ambulancias Pacífico'], ['cft-araucania.svg', 'CFT Araucanía'],
    ['solar-espectaculo.svg', 'Solar Espectáculo'], ['limari-travel.webp', 'Limarí Travel'], ['daza-maquinarias.webp', 'Daza Maquinarias'],
    ['asysam.webp', 'Asysam'], ['consultora-lawen.webp', 'Consultora Lawen'], ['zona-plaga.svg', 'Zona Plaga'],
]

const PROJECT_TYPES = [
    'Un sistema de gestión a medida',
    'Automatización de procesos',
    'Una plataforma web o tienda online',
    'Un sitio web simple',
    'Otro / aún no lo tengo claro',
]
const BUDGETS = [
    'Aún no lo sé',
    'Menos de $1.000.000 CLP',
    '$1.000.000 – $3.500.000 CLP',
    '$3.500.000 – $7.000.000 CLP',
    'Más de $7.000.000 CLP',
]
const FORM_INITIAL = { name: '', company: '', phone: '', email: '', message: '', projectType: PROJECT_TYPES[0], budget: BUDGETS[0] }

// Mapea el slug de la página de origen (?servicio=...) al valor exacto que ya
// existe en PROJECT_TYPES, para preseleccionar el servicio en el formulario.
const SERVICE_PARAM_TO_PROJECT_TYPE = {
    'sistemas-de-gestion': 'Un sistema de gestión a medida',
    'automatizacion-de-procesos': 'Automatización de procesos',
    'salud-y-bienestar': 'Un sistema de gestión a medida',
    'plataformas': 'Una plataforma web o tienda online',
}

// ── Navbar ────────────────────────────────────────────────────────────────────
const Navbar = () => {
    const [open, setOpen] = useState(false)
    const cerrar = () => setOpen(false)
    return (
        <header className="hm-nav">
            <div className="hm-wrap hm-nav-in">
                <a href="#home" aria-label="AgenciaSi, inicio" onClick={cerrar}><img src="/logo-light.png" alt="AgenciaSi" height="32" /></a>
                <nav className={`hm-menu ${open ? 'is-open' : ''}`} id="hm-menu" aria-label="Principal">
                    {NAV_LINKS.map(l => <a key={l.id} href={`#${l.id}`} onClick={cerrar}>{l.label}</a>)}
                    <Link to="/portal" onClick={cerrar}>Portal clientes</Link>
                    <a href="#contact" className="hm-btn hm-btn-sm" onClick={cerrar}>Conversemos</a>
                </nav>
                <button className="hm-burger" onClick={() => setOpen(o => !o)} aria-label={open ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={open} aria-controls="hm-menu">
                    {open ? <X size={24} /> : <Menu size={24} />}
                </button>
            </div>
        </header>
    )
}

// ── Página ────────────────────────────────────────────────────────────────────
export default function Home() {
    const [form, setForm] = useState(FORM_INITIAL)
    const [status, setStatus] = useState('')
    const [activo, setActivo] = useState(0)
    const { executeRecaptcha } = useGoogleReCaptcha()
    const [searchParams] = useSearchParams()
    // Origen de la visita (?servicio=slug) — se usa para preseleccionar el
    // desplegable y para que el correo que recibe el equipo diga de dónde
    // vino la consulta, no solo qué escribió la persona.
    const servicioParam = searchParams.get('servicio')
    // document.referrer solo sirve para una carga de página real (ej. alguien
    // llega desde Google) — una navegación interna con <Link> no lo actualiza,
    // por eso si venimos de una página de servicio la reconstruimos desde el
    // propio parámetro en vez de confiar en el referrer.
    const origenRef = useRef(
        SERVICE_PARAM_TO_PROJECT_TYPE[servicioParam] ? `agenciasi.cl/servicios/${servicioParam}` : (document.referrer || '')
    )

    useEffect(() => {
        const preselected = SERVICE_PARAM_TO_PROJECT_TYPE[servicioParam]
        if (preselected) setForm(f => ({ ...f, projectType: preselected }))
    }, [servicioParam])

    // La portada es siempre clara: evita destellos oscuros al hacer overscroll
    useEffect(() => {
        const prev = document.body.style.background
        document.body.style.background = '#fff'
        return () => { document.body.style.background = prev }
    }, [])

    const handleSubmit = useCallback(async (e) => {
        e.preventDefault()
        if (!executeRecaptcha) return
        const token = await executeRecaptcha('contact_form')
        setStatus('sending')
        // El equipo revisa esto en un correo compartido, no en un CRM con
        // ruteo automático — por eso el servicio y el origen van primero y
        // en mayúsculas, para que quien lo lea derive rápido sin tener que
        // leer todo el mensaje.
        const origenLinea = origenRef.current ? `\nPágina de origen: ${origenRef.current}` : ''
        const structuredMessage = `SERVICIO DE INTERÉS: ${form.projectType}${origenLinea}\n\n${form.message || '(sin mensaje adicional)'}`
        try {
            const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/api/contact`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...form, message: structuredMessage, recaptchaToken: token })
            })
            setStatus(res.ok ? 'success' : 'error')
            if (res.ok) {
                // Distinto del "form_submit" genérico (que se dispara con el evento
                // submit del navegador, sin importar si el fetch después falla) —
                // este solo se registra cuando la consulta realmente llegó.
                trackEvent('contact_form_success', { label: form.projectType })
                setForm(FORM_INITIAL)
            }
        } catch { setStatus('error') }
    }, [executeRecaptcha, form])

    const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

    const actual = PROJECTS[activo]

    return (
        <div className="hm">
            <Helmet>
                <title>AgenciaSI | Desarrollo Web, Apps y Sistemas a Medida en Chile</title>
                <meta name="description" content="Construimos sistemas a medida y automatizamos procesos en Chile. Software de gestión, plataformas, e-commerce e integración con IA. Plazos claros y resultados medibles." />
                <meta name="keywords" content="desarrollo web chile, sistemas a medida chile, automatizacion de procesos chile, empresa desarrollo software chile, desarrollo react chile, tienda online chile, automatizacion IA chile, agencia digital chile, web express, diseño web profesional" />
                <link rel="canonical" href="https://agenciasi.cl/" />
            </Helmet>

            <Navbar />

            <section id="home" className="hm-hero">
                <div className="hm-wrap">
                    <div className="hm-hero-txt">
                        <h1>Sistemas que le quitan trabajo manual a tu equipo.</h1>
                        <div>
                            <p>Diseñamos y programamos sistemas, plataformas y sitios web para empresas, centros de salud e instituciones en Chile.</p>
                            <div className="hm-cta">
                                <a href="#contact" className="hm-btn">Conversemos</a>
                                <a href="#cases" className="hm-link">Ver proyectos</a>
                            </div>
                        </div>
                    </div>
                    <div className="hm-mosaico">
                        {PORTADA.map((p, i) => (
                            <a key={p.name} href={p.url} target="_blank" rel="noopener noreferrer" className={`hm-pieza p${i + 1}`}>
                                <img src={`/proyectos/${p.img}.webp`} alt={`Sitio de ${p.name}`} width="1280" height="800" fetchPriority={i === 0 ? 'high' : 'auto'} />
                                <span><b>{p.name}</b> {p.tag} <ArrowUpRight size={16} aria-hidden="true" /></span>
                            </a>
                        ))}
                    </div>
                </div>
            </section>

            <section className="hm-clientes" aria-labelledby="hm-cli">
                <div className="hm-wrap">
                    <h2 id="hm-cli">Más de 60 proyectos entregados en Chile. Somos proveedores del Estado en ChileCompra.</h2>
                    <ul>{LOGOS.map(([f, n]) => <li key={f}><img src={`/clientes/${f}`} alt={n} loading="lazy" /></li>)}</ul>
                </div>
            </section>

            <section id="cases" className="hm-sec">
                <div className="hm-wrap">
                    <h2 className="hm-h2">Trabajos que puedes visitar hoy</h2>
                    <div className="hm-casos">
                        <ul>
                            {PROJECTS.map((p, i) => (
                                <li key={p.name} className={i === activo ? 'is-on' : ''}>
                                    <a href={p.url} target="_blank" rel="noopener noreferrer" onMouseEnter={() => setActivo(i)} onFocus={() => setActivo(i)}>
                                        <img className="hm-caso-img" src={`/proyectos/${p.img}.webp`} alt="" width="1280" height="800" loading="lazy" />
                                        <span className="hm-caso-nom">{p.name}<ArrowUpRight size={22} aria-hidden="true" /></span>
                                        <span className="hm-caso-tag">{p.tag}</span>
                                        <span className="hm-caso-desc">{p.desc}</span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                        <div className="hm-visor" aria-hidden="true">
                            <img key={actual.img} src={`/proyectos/${actual.img}.webp`} alt="" width="1280" height="800" />
                        </div>
                    </div>
                </div>
            </section>

            <section className="hm-salud">
                <div className="hm-wrap">
                    <h2 className="hm-h2">¿Tienes una consulta o un centro de salud?</h2>
                    <div>
                        <p>Ordenamos fichas, horas, recordatorios y contenido online en un solo lugar. Ya lo hacemos con psicólogos, terapeutas y estudios de movimiento.</p>
                        <Link to="/servicios/salud-y-bienestar" className="hm-btn hm-btn-inv">Ver sistemas para salud</Link>
                    </div>
                </div>
            </section>

            <section id="services" className="hm-sec">
                <div className="hm-wrap hm-serv">
                    <div>
                        <h2 className="hm-h2">Qué podemos hacer por ti</h2>
                        <p className="hm-lead">Si no sabes cuál necesitas, lo definimos juntos en la primera conversación.</p>
                    </div>
                    <ul>
                        {SERVICES.map(s => (
                            <li key={s.to}><Link to={s.to}><h3>{s.title}</h3><p>{s.desc}</p><ArrowRight size={22} aria-hidden="true" /></Link></li>
                        ))}
                        <li className="hm-serv-nota">También gestionamos campañas de Meta y Google Ads como complemento de tu sistema o sitio.</li>
                    </ul>
                </div>
            </section>

            <section id="methodology" className="hm-sec hm-pasos">
                <div className="hm-wrap">
                    <h2 className="hm-h2">El plazo y el precio, por escrito antes de empezar</h2>
                    <ol>{STEPS.map(s => <li key={s.title}><h3>{s.title}</h3><p>{s.desc}</p></li>)}</ol>
                </div>
            </section>

            <section id="contact" className="hm-sec">
                <div className="hm-wrap hm-contacto">
                    <div>
                        <h2 className="hm-h2">Cuéntanos qué te quita tiempo</h2>
                        <p className="hm-lead">Analizamos tu caso y te decimos honestamente si podemos ayudarte y cómo. Sin compromiso.</p>
                        <dl>
                            <dt>WhatsApp</dt><dd><a href={WA} target="_blank" rel="noopener noreferrer">+56 9 3293 0812</a></dd>
                            <dt>Correo</dt><dd><a href="mailto:contacto@agenciasi.cl">contacto@agenciasi.cl</a></dd>
                            <dt>Dónde estamos</dt><dd>San Clemente, Maule. Trabajamos en todo Chile de forma remota.</dd>
                        </dl>
                    </div>
                        <form className="hm-form" onSubmit={handleSubmit}>
                            <h3>Cuéntanos qué necesitas</h3>
                            <p>Te respondemos en menos de 24 horas hábiles, por WhatsApp o correo.</p>
                            <div className="hm-fields">
                                <div className="hm-field"><label htmlFor="f-name">Nombre completo *</label><input id="f-name" type="text" required placeholder="Juan Pérez" value={form.name} onChange={set('name')} autoComplete="name" /></div>
                                <div className="hm-field"><label htmlFor="f-email">Correo electrónico *</label><input id="f-email" type="email" required placeholder="juan@tuempresa.cl" value={form.email} onChange={set('email')} autoComplete="email" /></div>
                                <div className="hm-field"><label htmlFor="f-phone">Teléfono o celular *</label><input id="f-phone" type="tel" required placeholder="+56 9 1234 5678" value={form.phone} onChange={set('phone')} autoComplete="tel" /></div>
                                <div className="hm-field"><label htmlFor="f-company">Empresa o sitio web</label><input id="f-company" type="text" placeholder="tuempresa.cl" value={form.company} onChange={set('company')} autoComplete="organization" /></div>
                                <div className="hm-field">
                                    <label htmlFor="f-type">¿Qué necesitas?</label>
                                    <select id="f-type" value={form.projectType} onChange={set('projectType')}>{PROJECT_TYPES.map(t => <option key={t}>{t}</option>)}</select>
                                    {form.projectType === 'Un sitio web simple' && (
                                        <p className="hm-hint">Para un sitio web simple tenemos <Link to="/sitio-web">Web Express</Link>, que puedes contratar directamente.</p>
                                    )}
                                </div>
                                <div className="hm-field">
                                    <label htmlFor="f-budget">Presupuesto estimado del proyecto</label>
                                    <select id="f-budget" value={form.budget} onChange={set('budget')}>{BUDGETS.map(b => <option key={b}>{b}</option>)}</select>
                                </div>
                                <div className="hm-field"><label htmlFor="f-msg">Detalles adicionales</label><textarea id="f-msg" rows={3} placeholder="Cuéntanos más sobre tu negocio o qué necesitas..." value={form.message} onChange={set('message')} /></div>
                                <button type="submit" className="hm-btn hm-submit" disabled={status === 'sending'}>
                                    {status === 'sending' ? 'Enviando...' : <>Solicitar conversación <ArrowRight size={16} /></>}
                                </button>
                                {status === 'success' && <div className="hm-ok" role="status"><CheckCircle2 size={16} /> ¡Listo! Recibimos tu solicitud — te respondemos en menos de 24 horas hábiles por WhatsApp o correo.</div>}
                                {status === 'error' && <div className="hm-err" role="alert">Error al enviar. Escríbenos directamente al WhatsApp.</div>}
                                <p className="hm-fine">Sin spam · www.agenciasi.cl</p>
                            </div>
                        </form>
                </div>
            </section>

            <footer className="hm-foot">
                <div className="hm-wrap">
                    <img src="/logo-dark.png" alt="AgenciaSi" height="34" />
                    <ul>
                        {SERVICES.map(s => <li key={s.to}><Link to={s.to}>{s.title}</Link></li>)}
                        <li><Link to="/servicios/salud-y-bienestar">Salud y bienestar</Link></li>
                    </ul>
                    <ul>
                        <li><Link to="/portal">Portal clientes</Link></li>
                        <li><Link to="/terminos-condiciones">Términos y condiciones</Link></li>
                        <li><Link to="/politica-privacidad">Privacidad</Link></li>
                        <li><a href="https://publicidadtalca.cl" target="_blank" rel="noopener noreferrer">Publicidad Talca</a></li>
                    </ul>
                    <p>© 2026 AgenciaSi</p>
                </div>
            </footer>

            <a className="hm-wa" href={WA} target="_blank" rel="noopener noreferrer" aria-label="Escribir por WhatsApp">
                    <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="white" aria-hidden="true">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                        <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.126 1.534 5.856L.057 23.215a.75.75 0 0 0 .916.916l5.36-1.477A11.943 11.943 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.907 0-3.693-.502-5.241-1.381l-.375-.217-3.884 1.07 1.07-3.884-.217-.375A9.956 9.956 0 0 1 2 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/>
                    </svg>
            </a>
        </div>
    )
}

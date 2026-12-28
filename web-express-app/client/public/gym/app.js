import * as L from './logic.js?v=10'

const $ = s => document.querySelector(s)
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const SEMANA = [1, 2, 3, 4, 5, 6, 0]
const COLOR_DIA = { 1: 'rojo', 2: 'azul', 4: 'amarillo', 5: 'verde', 6: 'blanco', 3: 'azul', 0: 'rojo' }
const TIPOS = { barra: 'Barra', mancuerna: 'Mancuernas', maquina: 'Máquina o polea', asistido: 'Asistido', corporal: 'Peso corporal' }
const PESO_DE = { barra: 'kg con la barra', mancuerna: 'kg por mancuerna', maquina: 'kg', asistido: 'kg de ayuda' }
const corta = s => L.fecha(s).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' })

// ── Datos: IndexedDB. No usar localStorage: el sitio de la agencia comparte
// dominio y lo vacía entero cuando falla (ErrorBoundary.jsx).
const abrir = () => new Promise((ok, mal) => {
  const r = indexedDB.open('mi-rutina', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('kv')
  r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error)
})
let db, S
const leer = k => new Promise((ok, mal) => {
  const r = db.transaction('kv').objectStore('kv').get(k)
  r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error)
})
let miCambio = false // la rutina se editó en este mismo celular
function guardar() { if (miCambio) { S.rutinaVista = firma(); miCambio = false } persistir(); programarSync() }
// Cada persona tiene su propio registro: en un celular compartido no se mezclan
const clave = u => u && u !== 'martin' ? `estado:${u}` : 'estado'
// El plan de comidas y la meta de peso son de Martin; para el resto no se muestran
const esMartin = () => !S.usuario || S.usuario === 'martin'
// Meta y comidas de cada persona: son privadas, llegan del servidor con su clave y nunca van en el código
const baja = () => S.perfil?.meta === 'bajar'
const conPlan = () => esMartin() || !!S.perfil?.comidas
const Nombre = u => u[0].toUpperCase() + u.slice(1)
function persistir() {
  const falla = () => avisar('No se pudo guardar. Exporta un respaldo desde Ajustes.')
  try {
    const t = db.transaction('kv', 'readwrite')
    t.objectStore('kv').put(JSON.parse(JSON.stringify(S)), clave(S.usuario))
    t.objectStore('kv').put(S.usuario || '', 'usuario')
    t.objectStore('kv').put(nube.token || '', 'token')
    t.onerror = t.onabort = falla
  } catch { falla() }
}
const inicial = () => ({
  v: 1, routine: L.rutinaInicial(), sessions: [], active: null, timer: null,
  body: [{ d: L.ymd(), kg: 55, ejemplo: true }], sueno: [], cintura: [], altura: null, meals: {}, mealsT: {}, borrados: {}, cfgT: 0, extra: false, barKg: 20, sound: true,
  created: Date.now(), backup: null,
})

// ── Sincronización con el servidor (opcional; sin conexión todo sigue en el celular) ──
const nube = { token: '', visto: null, cuando: null, estado: '' }
let tSync, sincronizando = false, otra = false, fallos = 0
const foto = () => JSON.stringify(L.compartido(S))
function programarSync() {
  if (!nube.token || foto() === nube.visto) return
  clearTimeout(tSync); tSync = setTimeout(sincronizar, 1000)
}
async function pedir(ruta, datos, token) {
  const r = await fetch(`/gym/api/${ruta}`, {
    method: datos ? 'POST' : 'GET', cache: 'no-store', signal: AbortSignal.timeout(20000),
    headers: { ...(datos && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) },
    body: datos && JSON.stringify(datos),
  })
  const j = await r.json()
  if (!r.ok) throw Object.assign(new Error(j.error), { code: r.status })
  return j
}
async function sincronizar() {
  if (!nube.token) return
  if (sincronizando) { otra = true; return }
  sincronizando = true
  // Si cambia la persona a mitad de camino, se descarta: nunca mezclar datos de dos
  const token = nube.token, sigue = () => { if (nube.token !== token) throw Object.assign(new Error('cambio'), { code: 'cambio' }) }
  try {
    for (let i = 0; ; i++) {
      const { rev, data, perfil = null } = await pedir('estado', null, token)
      sigue()
      const otro = JSON.stringify(perfil) !== JSON.stringify(S.perfil ?? null)
      S.perfil = perfil
      if (data && !L.respaldoValido(data)) throw new Error('datos')
      const antes = foto(), union = L.fusionar(S, data || S)
      Object.assign(S, union); nube.visto = foto()
      if (otro || nube.visto !== antes) { persistir(); if (!document.activeElement?.matches('input, select') && !$('#dlg').open) pintar() }
      if (data && JSON.stringify(L.fusionar(data, data)) === nube.visto) break
      try { await pedir('estado', { rev, data: union }, token); sigue(); break } catch (e) { if (e.code !== 409 || i > 3) throw e }
    }
    nube.cuando = Date.now(); nube.estado = ''; fallos = 0
  } catch (e) {
    sincronizando = false
    if (e.code === 'cambio') { otra = false; if (nube.token) sincronizar(); return }
    nube.visto = null
    nube.estado = navigator.onLine ? 'No se pudo sincronizar. Se intentará de nuevo.' : 'Sin internet. Se sincronizará al volver.'
    // Reintenta a los 3, 6, 12… segundos, hasta cada 5 minutos
    clearTimeout(tSync); tSync = setTimeout(sincronizar, Math.min(3e5, 3000 * 2 ** fallos++))
    if (e.code === 401) { nube.token = ''; persistir(); avisar('La clave cambió. Conéctate de nuevo en Ajustes.') }
  }
  sincronizando = false
  if ($('#nube')) $('#nube').innerHTML = vNube()
  if (otra) { otra = false; programarSync() }
}
const vNube = () => nube.token
  ? `<p>Conectado como <b>${esc(Nombre(S.usuario || 'martin'))}</b>.</p><p>${nube.estado || (nube.cuando ? `<span class="sube">✓ Guardado en el servidor</span> a las ${new Date(nube.cuando).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false })}.` : 'Sincronizando…')}</p>
    <p class="tenue chico">Se sincroniza sola en todos tus dispositivos.</p><button class="link peligro" data-a="desconectar">Salir o cambiar de persona</button>`
  : `<p class="tenue">${S.usuario ? `Estos son los datos de ${esc(Nombre(S.usuario))}. ` : ''}Con tu clave, los datos se guardan en el servidor y los ves en todos tus dispositivos. Cada persona tiene la suya.</p>
    <form data-f="clave" class="fila" style="align-items:end"><label class="campo" style="flex:1">Tu clave<input name="clave" type="password" autocomplete="current-password" autocapitalize="none" required></label><button class="btn pri">Conectar</button></form>`
const borrar = k => { (S.borrados ||= {})[k] = Date.now() }
const cambioCfg = () => { S.cfgT = Date.now(); miCambio = true }

const icono = d => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const ICONO = {
  hoy: icono('<path d="M2 12h20M6 6v12M9 8v8M18 6v12M15 8v8"/>'), progreso: icono('<path d="M3 20h18M4 15l5-5 4 3 7-8"/>'),
  comida: icono('<path d="M6 3v7a2 2 0 0 0 4 0V3M8 12v9M17 21v-7M17 14c-2 0-3-2-3-5s1-6 3-6z"/>'), rutina: icono('<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>'),
  huincha: icono('<path d="M3 8h18v8H3zM7 8v4M11 8v3M15 8v4M19 8v3"/>'),
  luna: icono('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>'),
  ajustes: icono('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'), play: icono('<path d="M7 4l12 8-12 8z" fill="currentColor"/>'),
}

// ── Estado de pantalla ──
const ui = { tab: 'hoy', dow: new Date().getDay(), ej: null, serie: 0, graf: null, nuevo: null, editDia: null }
const diaDe = dow => S.routine.find(d => d.dow === dow)
const hechasSemana = () => {
  const lun = L.lunesDe(L.ymd())
  return new Set(S.sessions.filter(s => L.lunesDe(s.date) === lun).map(s => s.dow))
}
const esMovil = matchMedia('(display-mode: standalone)').matches || navigator.standalone

let tAviso
function avisar(t) { $('#aviso').textContent = t; clearTimeout(tAviso); tAviso = setTimeout(() => { $('#aviso').textContent = '' }, 4000) }

// ── Aviso animado cuando llega una rutina nueva desde el servidor ──
// Solo cuentan los días y ejercicios; lo que uno mismo edita en este celular no avisa (ver guardar)
const firma = (r = S.routine) => JSON.stringify(r.map(d => [d.dow, d.name, d.exs.map(e => e.name)]))
let tNoti
function avisarRutina() {
  if (nuevo() || S.active || $('#dlg').open || !$('#noti').hidden) return
  const f = firma(), antes = S.rutinaVista
  if (f === antes) return
  S.rutinaVista = f; persistir()
  // Primera vez en este celular: solo se anuncia si es la rutina mixta, que se carga desde el servidor
  if (!antes && f !== firma(L.rutinaMixta())) return
  const dias = S.routine.filter(d => d.exs.length), n = $('#noti')
  n.innerHTML = `<button class="cuerpo" data-a="vernoti">${llama('--f:1')}<span><b>${S.usuario ? `${esc(Nombre(S.usuario))}, tu` : 'Tu'} rutina nueva está lista</b><span class="chico">${plural(dias.length, 'día', 'días')}, ${plural(dias.reduce((t, d) => t + d.exs.length, 0), 'ejercicio', 'ejercicios')}. Toca para verla.</span>
    <span class="focos">${SEMANA.map(x => { const i = dias.findIndex(d => d.dow === x); return `<i class="${i < 0 ? '' : 'on'}" style="--i:${i}">${DIAS[x].slice(0, 2)}</i>` }).join('')}</span></span></button><button class="x" data-a="cerrarnoti" aria-label="Cerrar aviso">×</button>`
  $('#aviso').textContent = ''
  n.className = ''; n.hidden = false; navigator.vibrate?.([60, 60, 120])
  clearTimeout(tNoti); tNoti = setTimeout(cerrarNoti, 12000)
}
function cerrarNoti() {
  const n = $('#noti'); clearTimeout(tNoti)
  if (n.hidden) return
  n.className = 'sale'; setTimeout(() => { n.hidden = true; n.innerHTML = '' }, 260)
}

// ── Dibujos ──
function barraSvg(porLado, titulo, W = 340) {
  const cy = 50
  let x = 92, izq = '', der = ''
  for (const p of porLado) {
    x -= p.w + (p.aire || 2)
    const c = `y="${cy - p.h / 2}" width="${p.w}" height="${p.h}" rx="3" class="${p.vacio ? 'hueco' : 'disco'}${p.nuevo ? ' nuevo' : ''}"`
    const f = p.vacio ? '' : `fill:var(--d-${p.c});color:var(--d-${p.c});`
    izq += `<rect x="${x}" ${c} style="${f}--desde:-60px"/>`
    der += `<rect x="${W - x - p.w}" ${c} style="${f}--desde:60px"/>`
  }
  return `<svg class="barra" viewBox="0 0 ${W} 100" role="img" aria-label="${esc(titulo)}">
    <rect class="acero" x="6" y="${cy - 4}" width="${W - 12}" height="8" rx="4"/>
    <rect class="acero" x="92" y="${cy - 8}" width="6" height="16" rx="2"/><rect class="acero" x="${W - 98}" y="${cy - 8}" width="6" height="16" rx="2"/>
    ${izq}${der}</svg>`
}
function barraSemana() {
  const ok = hechasSemana(), dias = S.routine.filter(d => d.exs.length)
  const n = dias.filter(d => ok.has(d.dow)).length
  const svg = barraSvg(dias.map((d, i) => ({ w: 11, aire: 5, h: 92 - i * 8, c: COLOR_DIA[d.dow], vacio: !ok.has(d.dow), nuevo: ui.nuevo === d.dow })),
    `${n} de ${dias.length} entrenamientos esta semana`, 230)
  ui.nuevo = null
  return `<div class="semana">${svg}<p><b class="cifra">${n} de ${dias.length}</b><span class="tenue chico">${n >= dias.length ? 'Semana completa' : 'entrenamientos esta semana'}</span></p></div>`
}
const DISCO = { 25: ['rojo', 92, 14], 20: ['azul', 92, 12], 15: ['amarillo', 80, 11], 10: ['verde', 66, 10], 5: ['blanco', 50, 8], 2.5: ['rojo', 40, 7], 1.25: ['blanco', 32, 6] }
function barraPeso(w) {
  if (w == null) return ''
  const p = L.discosPorLado(w, S.barKg)
  if (!p) return `<p class="tenue chico">Menos que la barra de ${L.num(S.barKg)} kg. Usa una barra más liviana.</p>`
  const t = p.discos.length ? `Por lado: ${p.discos.map(d => L.num(d)).join(' + ')} kg` : 'Barra sola'
  return barraSvg(p.discos.map(d => ({ c: DISCO[d][0], h: DISCO[d][1], w: DISCO[d][2] })), t) +
    `<p class="tenue chico">${t}${p.falta ? `. Faltan ${L.num(p.falta)} kg por lado que no se pueden armar` : ''}</p>`
}

function grafico(id, pts, { u, sueltos = [], meta = null, metaTxt = 'Meta' }) {
  const W = 340, H = 170, izq = 38, der = 14, arr = 30, aba = 24
  const todos = [...pts, ...sueltos], t = p => +L.fecha(p.d)
  const vs = [...todos.map(p => p.v), ...(meta == null ? [] : [meta])]
  let lo = Math.min(...vs), hi = Math.max(...vs)
  const aire = Math.max((hi - lo) * .15, hi * .01, .5); lo = Math.max(0, lo - aire); hi += aire
  const t0 = Math.min(...todos.map(t)), t1 = Math.max(...todos.map(t))
  const x = p => t1 === t0 ? (izq + W - der) / 2 : izq + (t(p) - t0) / (t1 - t0) * (W - izq - der)
  const y = v => arr + (hi - v) / (hi - lo) * (H - arr - aba)
  const guias = [lo, (lo + hi) / 2, hi].map(v => `<line class="guia" x1="${izq}" x2="${W - der}" y1="${y(v)}" y2="${y(v)}"/><text x="${izq - 6}" y="${y(v) + 4}" text-anchor="end">${L.num(v, 1)}</text>`).join('')
  const datos = pts.map(p => [Math.round(x(p) * 10) / 10, `${p.et || corta(p.d)}: ${L.num(p.v)} ${u}`])
  return `<div class="grafico" data-pts='${esc(JSON.stringify(datos))}'><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(id)}">
    ${guias}<text x="${izq}" y="${H - 6}">${corta(L.ymd(new Date(t0)))}</text>${t1 > t0 ? `<text x="${W - der}" y="${H - 6}" text-anchor="end">${corta(L.ymd(new Date(t1)))}</text>` : ''}
    <line class="cruz" y1="${arr}" y2="${H - aba}" x1="-9" x2="-9"/>
    ${meta == null ? '' : `<line class="lmeta" x1="${izq}" x2="${W - der}" y1="${y(meta)}" y2="${y(meta)}"/><text class="tmeta" x="${W - der}" y="${y(meta) - 5}" text-anchor="end">${metaTxt} ${L.num(meta)}</text>`}
    ${sueltos.map(p => `<circle class="suelto" cx="${x(p)}" cy="${y(p.v)}" r="3"/>`).join('')}
    <polyline class="linea" points="${pts.map(p => `${x(p)},${y(p.v)}`).join(' ')}"/>
    ${pts.map(p => `<circle class="punto" cx="${x(p)}" cy="${y(p.v)}" r="5"/>`).join('')}</svg><div class="globo" hidden></div></div>`
}

// Últimas 14 noches; la franja marca las 7 a 9 horas recomendadas
function graficoSueno() {
  const W = 340, H = 170, izq = 38, arr = 30, aba = 24, n = 14, paso = (W - izq - 10) / n
  const dias = [...Array(n)].map((_, i) => { const x = L.fecha(L.ymd()); x.setDate(x.getDate() - n + 1 + i); return L.ymd(x) })
  const por = new Map(S.sueno.map(s => [s.d, s])), tope = Math.max(10, ...dias.map(d => (por.get(d)?.min || 0) / 60))
  const y = h => arr + (tope - h) / tope * (H - arr - aba), x = i => izq + paso * (i + .5)
  const datos = dias.flatMap((d, i) => por.has(d) ? [[Math.round(x(i) * 10) / 10, `${corta(d)}: ${L.horas(por.get(d).min)}`]] : [])
  if (!datos.length) return '<p class="tenue chico">Sin noches anotadas en las últimas 2 semanas.</p>'
  return `<div class="grafico" data-pts='${esc(JSON.stringify(datos))}'><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Horas de sueño de las últimas 14 noches">
    <rect class="franja" x="${izq}" y="${y(9)}" width="${W - izq - 10}" height="${y(7) - y(9)}"/>
    ${[0, 7, 9].map(h => `<line class="guia" x1="${izq}" x2="${W - 10}" y1="${y(h)}" y2="${y(h)}"/><text x="${izq - 6}" y="${y(h) + 4}" text-anchor="end">${h} h</text>`).join('')}
    <line class="cruz" y1="${arr}" y2="${H - aba}" x1="-9" x2="-9"/>
    ${dias.map((d, i) => por.has(d) ? `<path class="noche" d="M${x(i) - 7} ${y(0)}V${y(por.get(d).min / 60) + 4}l4 -4h6l4 4V${y(0)}z"/>` : '').join('')}
    <text x="${izq}" y="${H - 6}">${corta(dias[0])}</text><text x="${W - 10}" y="${H - 6}" text-anchor="end">Hoy</text></svg><div class="globo" hidden></div></div>
    <p class="clave"><span><i class="f"></i>7 a 9 horas, lo recomendado</span></p>`
}

// ── Racha, premios e imagen para compartir ──
const planDias = () => S.routine.filter(d => d.exs.length).length || 1
const miRacha = () => L.racha(S.sessions, L.ymd(), planDias())
const misPremios = () => L.premios(S.sessions, L.ymd(), planDias())
const plural = (n, uno, dos) => `${n} ${n === 1 ? uno : dos}`
const HEX = { rojo: '#FF4D78', azul: '#4C93FF', amarillo: '#FFD23D', verde: '#2BE38C', blanco: '#E6EEFF' }
// Un disco de luz visto de frente: es la medalla de cada premio
function discoSvg(p) {
  const t = p.listo ? HEX[p.color] : 'currentColor'
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${p.listo
    ? `<circle cx="50" cy="50" r="46" fill="${t}" fill-opacity=".14" stroke="${t}" stroke-width="5"/><circle cx="50" cy="50" r="37" fill="none" stroke="${t}" stroke-opacity=".5" stroke-dasharray="17.4 5.85"/>`
    : '<circle cx="50" cy="50" r="47" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 4"/>'}
    <text x="50" y="${p.cifra.length > 3 ? 58 : 61}" text-anchor="middle" fill="${t}" style="font:700 ${p.cifra.length > 3 ? 21 : 32}px var(--num)">${p.cifra}</text></svg>`
}
function lineaRacha() {
  if (!S.sessions.length) return ''
  const r = miRacha(), n = misPremios().filter(p => p.listo).length
  return `<button class="racha" data-a="tab" data-v="premios"><span class="cifra">${r.dias}</span><span><b>${r.dias === 1 ? 'entrenamiento de racha' : 'entrenamientos de racha'}</b><span class="tenue chico">${avisoRacha(r)}</span></span><span class="link">${plural(n, 'premio', 'premios')}</span></button>`
}
const avisoRacha = r => !r.dias ? 'Entrena hoy y empieza una nueva.' : r.faltan ? `Entrena ${plural(r.faltan, 'vez', 'veces')} más hasta el domingo para mantenerla.` : 'Esta semana ya está a salvo.'
function vPremios() {
  const r = miRacha(), ps = misPremios(), ok = ps.filter(p => p.listo), no = ps.filter(p => !p.listo)
  const medalla = p => `<li>${p.listo ? `<button data-a="compartir" data-v="${p.id}" aria-label="Compartir ${p.name}">${discoSvg(p)}<b>${p.name}</b></button>` : `<div class="tenue">${discoSvg(p)}<b>${p.name}</b><span class="chico">${L.num(p.valor, 0)} de ${L.num(p.meta)}${p.tipo === 'kilos' ? ' kg' : ''}</span></div>`}</li>`
  return `<button class="link" data-a="tab" data-v="hoy">Volver a hoy</button><h1>Racha</h1>
    <div class="cifras"><div><div class="cifra" style="font-size:92px">${r.dias}</div><span>${r.dias === 1 ? 'entrenamiento seguido' : 'entrenamientos seguidos'}</span></div>${r.mejor > r.dias ? `<div style="align-self:end"><div class="cifra">${r.mejor}</div><span>tu mejor racha</span></div>` : ''}</div>
    <p>${avisoRacha(r)}</p><p class="tenue chico">Los días de descanso no la cortan y puedes faltar una vez por semana.</p>
    ${r.dias ? '<button class="btn pri ancho" data-a="compartir" data-v="racha">Compartir racha</button>' : ''}
    <h2>Premios</h2>${ok.length ? `<p class="tenue chico">Toca uno para compartirlo.</p><ul class="medallas">${ok.map(medalla).join('')}</ul>` : '<p class="tenue">Termina tu primer entrenamiento para ganar el primero.</p>'}
    <h2>Por ganar</h2><ul class="medallas">${no.map(medalla).join('')}</ul>`
}
// Imagen vertical 1080 × 1920 (historia). Deja libres los bordes que tapa Instagram. Nunca incluye el peso corporal.
async function imagen(que) {
  await document.fonts.load('700 100px Oxanium').catch(() => {})
  const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1920 }), x = c.getContext('2d')
  const r = miRacha(), p = misPremios().find(q => q.id === que), s = que.startsWith('sesion:') && S.sessions.find(q => `sesion:${q.id}` === que)
  const color = p ? p.color : s ? COLOR_DIA[s.dow] : 'rojo'
  const cifra = p ? p.cifra : s ? String(Math.max(1, Math.round((s.end - s.start) / 6e4))) : String(r.dias)
  const titulo = p ? p.name : s ? s.name : r.dias === 1 ? 'Entrenamiento de racha' : 'Entrenamientos de racha'
  const bajo = p ? 'Premio ganado' : s ? `${plural(s.exs.reduce((n, e) => n + L.hechas(e).length, 0), 'serie', 'series')}, ${L.num(L.volumen(s), 0)} kg movidos` : 'Sin cortar la racha'
  const letra = (t, y, px, col, max = 900, fam = 'Oxanium, sans-serif', peso = 700) => {
    x.textAlign = 'center'; x.fillStyle = col
    do { x.font = `${peso} ${px}px ${fam}`; px -= 4 } while (x.measureText(t).width > max && px > 30)
    x.fillText(t, 540, y)
  }
  const luz = HEX[color], anillo = (rad, w, brillo, trazo = [], alfa = 1) => {
    x.save(); x.globalAlpha = alfa; x.shadowColor = luz; x.shadowBlur = brillo; x.strokeStyle = luz; x.lineWidth = w; x.setLineDash(trazo)
    x.beginPath(); x.arc(540, 760, rad, 0, 7); x.stroke(); x.restore()
  }
  x.fillStyle = '#080C1A'; x.fillRect(0, 0, 1080, 1920)
  const halo = x.createRadialGradient(540, 760, 60, 540, 760, 900)
  halo.addColorStop(0, `${luz}55`); halo.addColorStop(1, `${luz}00`); x.fillStyle = halo; x.fillRect(0, 0, 1080, 1920)
  x.fillStyle = '#5E6C96'; x.fillRect(0, 748, 1080, 24)
  x.fillStyle = '#0D1326'; x.beginPath(); x.arc(540, 760, 430, 0, 7); x.fill()
  anillo(425, 34, 90); anillo(355, 6, 0, [2 * Math.PI * 355 / 12 * .75, 2 * Math.PI * 355 / 12 * .25], .6)
  x.textBaseline = 'middle'; letra(cifra, s ? 730 : 780, 340, '#FFFFFF', 580)
  if (s) letra(cifra === '1' ? 'minuto' : 'minutos', 945, 72, luz, 460)
  x.textBaseline = 'alphabetic'; letra(titulo, 1370, 96, '#FFFFFF'); letra(bajo, 1450, 46, '#A9B5D9', 900, 'system-ui, sans-serif', 500)
  if (S.usuario) letra(Nombre(S.usuario), 1540, 46, '#FFFFFF', 900, 'system-ui, sans-serif', 700)
  const blob = await new Promise(ok => c.toBlob(ok, 'image/png'))
  return new File([blob], 'mi-rutina.png', { type: 'image/png' })
}
let foto4ig = null

// ── Textos de series ──
// El cardio se guarda en segundos, pero se muestra y se ajusta en minutos
const cardio = e => e.unit === 'seg' && e.min >= 300
const dur = s => s < 120 ? `${s} s` : s % 60 ? `${L.reloj(s)} min` : `${s / 60} min`
const rango = e => {
  const n = e.sets.length ?? e.sets, k = cardio(e) ? 60 : 1, r = e.min === e.max ? e.min / k : `${e.min / k} a ${e.max / k}`
  return cardio(e) ? `${n > 1 ? `${n} × ` : ''}${r} min` : `${n} × ${r}${e.unit === 'seg' ? ' s' : ''}`
}
const serieTxt = (e, s) => e.kind === 'corporal' ? (e.unit === 'seg' ? dur(s.r) : `${s.r} reps`) : `${s.w == null ? '–' : L.num(s.w)} kg × ${s.r}`
function ultimaTxt(u) {
  const h = L.hechas(u.ex)
  if (u.ex.kind === 'corporal') return h.map(s => serieTxt(u.ex, s)).join(', ')
  return h.every(s => s.w === h[0].w) ? `${L.num(h[0].w)} kg × ${h.map(s => s.r).join(', ')}` : h.map(s => serieTxt(u.ex, s)).join(', ')
}

const mini = e => { const g = L.guia(e.name); return g ? `<img class="mini" src="${g.fotos.at(-1)}" alt="" loading="lazy" width="64" height="48">` : '' }

// ── Entrada: sin sesión iniciada solo se ve esta pantalla ──
const nuevo = () => !nube.token && !S.sinClave
const vBienvenida = () => `<div class="hola"><h1>Mi rutina</h1>${barraSvg(['rojo', 'azul', 'amarillo', 'verde'].map((c, i) => ({ w: 13, h: 92 - i * 12, c, nuevo: true })), 'Barra con discos')}
    <p>Escribe tu clave para ver tus datos.</p>
    <form data-f="clave"><label class="campo">Tu clave<input name="clave" type="password" autocomplete="current-password" autocapitalize="none" required></label><button class="btn pri grande ancho">Entrar</button></form>
    <button class="link centro" data-a="sinclave">Usar sin clave, solo en este celular</button></div>${esMovil ? '' : instalar(true)}`
const cabecera = t => `<div class="cab"><h1>${esc(t)}</h1><button class="yo" data-a="tab" data-v="ajustes" aria-label="Cuenta y ajustes">${S.usuario ? esc(S.usuario[0].toUpperCase()) : ICONO.ajustes}</button></div>`

// ── Sueño ──
function lineaSueno() {
  const s = S.sueno.find(x => x.d === L.ymd()), p = L.promedioSueno(S.sueno, L.ymd())
  const abajo = s && s.min < 360 ? 'Dormiste poco. Si hoy te cuesta, mantén el peso en vez de subirlo.' : p ? `Promedio de la semana: ${L.horas(p.min)}.` : 'Lo ideal es de 7 a 9 horas.'
  return `<button class="racha sueno" data-a="sueno" data-v="${L.ymd()}">${ICONO.luna}<span><b>${s ? `Dormiste ${L.horas(s.min)}` : '¿Cuánto dormiste anoche?'}</b><span class="tenue chico">${abajo}</span></span><span class="link">${s ? 'Cambiar' : 'Anotar'}</span></button>`
}
const CALIDAD = { 1: 'Mal', 2: 'Regular', 3: 'Bien' }
function formSueno(d) {
  const s = S.sueno.find(x => x.d === d), base = s || S.sueno.at(-1) || { de: '23:00', a: '07:00' }
  dialogo(`<h3>Horas de sueño</h3><form data-f="sueno">
    <label class="campo">Día en que despertaste<input type="date" name="d" value="${d}" max="${L.ymd()}" required></label>
    <div class="dos"><label class="campo">Me dormí<input type="time" name="de" value="${base.de}" required></label><label class="campo">Desperté<input type="time" name="a" value="${base.a}" required></label></div>
    <div class="cifra total" id="total" aria-live="polite">${L.horas(L.minutosSueno(base.de, base.a))}</div>
    <fieldset><legend>¿Cómo dormiste? (opcional)</legend><div class="opciones">${Object.entries(CALIDAD).map(([k, n]) => `<label><input type="radio" name="cal" value="${k}" ${s?.cal === +k ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></fieldset>
    <button class="btn pri ancho" autofocus>Guardar</button></form><button class="btn ancho" data-a="cerrar">Cancelar</button>`)
}
function vSueno() {
  const p = L.promedioSueno(S.sueno, L.ymd())
  return `<h2 id="sueno">Sueño</h2>${p ? `<div class="cifras"><div><div class="cifra">${L.horas(p.min)}</div><span>promedio de ${p.n === 1 ? '1 noche' : `${p.n} noches`} en los últimos 7 días</span></div></div>` : ''}
    ${S.sueno.length ? graficoSueno() : '<p class="tenue">Anota a qué hora te dormiste y despertaste. Aquí verás tu promedio.</p>'}
    <button class="btn ancho" data-a="sueno" data-v="${L.ymd()}">Anotar sueño</button>
    ${S.sueno.length ? `<details><summary>Ver noches</summary><table><tr><th>Fecha</th><th>Sueño</th><th></th></tr>${S.sueno.slice(-60).reverse().map(n => `<tr><td>${corta(n.d)}</td><td>${L.horas(n.min)}<br><span class="tenue chico">${n.de} a ${n.a}${n.cal ? `, ${CALIDAD[n.cal].toLowerCase()}` : ''}</span></td><td><button class="link" data-a="sueno" data-v="${n.d}">Editar</button> <button class="link peligro" data-a="borrasueno" data-v="${n.d}" style="margin-left:12px">Borrar</button></td></tr>`).join('')}</table></details>` : ''}`
}

// ── Peso objetivo (viene en el perfil privado) ──
function miMeta() {
  const o = S.perfil?.objetivo
  if (!o) return null
  const p = L.promedios(S.body).at(-1)
  return { o, ...L.avanceMeta(o, p ? p.kg : o.desde, L.ymd()) }
}
const fechaLarga = s => L.fecha(s).toLocaleDateString('es-CL', { day: 'numeric', month: 'long' })
const estadoMeta = m => m.lista ? '¡Meta cumplida! Ahora toca mantenerla.' : m.dias < 0 ? `Te faltan ${L.num(m.faltan, 1)} kg. La fecha ya pasó: pon una nueva y sigue.`
  : `Faltan ${L.num(m.faltan, 1)} kg y ${m.dias ? plural(m.dias, 'día', 'días') : 'es hoy'}.`
const barraMeta = m => `<span class="riel" role="img" aria-label="${Math.round(m.parte * 100)} % del camino"><i style="width:${m.parte * 100}%"></i></span>`
function lineaMeta() {
  const m = miMeta()
  return m ? `<button class="racha meta" data-a="tab" data-v="progreso"><span class="cifra">${L.num(m.o.kg)}<small> kg</small></span><span><b>Tu meta al ${fechaLarga(m.o.fecha)}</b><span class="tenue chico">${estadoMeta(m)}</span>${barraMeta(m)}</span></button>` : ''
}
function vMeta() {
  const m = miMeta()
  return m ? `<div class="nota lameta"><b>Meta: ${L.num(m.o.kg)} kg al ${fechaLarga(m.o.fecha)}</b><p>${estadoMeta(m)}</p>${barraMeta(m)}<span class="fila entre chico tenue"><span>${L.num(m.o.desde)} kg</span><span>${L.num(m.o.kg)} kg</span></span></div>` : ''
}

// ── Cintura (semanal) e IMC ──
const altura = () => S.altura || S.perfil?.altura || null
function lineaCintura() {
  const u = S.cintura.at(-1)
  // Recuerda una vez por semana, solo a quien ya la mide o busca bajar de peso
  if (u ? (L.fecha(L.ymd()) - L.fecha(u.d)) / 864e5 < 6.5 : !baja()) return ''
  return `<button class="racha cint" data-a="cintura">${ICONO.huincha}<span><b>Mide tu cintura</b><span class="tenue chico">${u ? `La última: ${L.num(u.cm)} cm, ${corta(u.d)}.` : 'Una vez por semana, en ayunas.'}</span></span><span class="link">Anotar</span></button>`
}
function formCintura() {
  dialogo(`<h3>Medida de cintura</h3><p class="tenue chico" style="margin-top:6px">En la mañana, de pie. Pasa la huincha a la altura del ombligo, sin apretar, y mide después de botar el aire.</p><form data-f="cintura">
    <label class="campo">Cintura (cm)<input name="cm" inputmode="decimal" required autocomplete="off" placeholder="0,0" autofocus></label>
    <label class="campo">Fecha<input type="date" name="d" value="${L.ymd()}" max="${L.ymd()}" required></label>
    <button class="btn pri ancho">Guardar</button></form><button class="btn ancho" data-a="cerrar">Cancelar</button>`)
}
function vCintura() {
  const l = S.cintura, u = l.at(-1), dif = l.length > 1 ? Math.round((u.cm - l[0].cm) * 10) / 10 : null, ref = altura() ? altura() / 2 : null
  return `<h2 style="margin-top:20px">Cintura</h2>${u ? `<div class="cifras"><div><div class="cifra">${L.num(u.cm)} cm</div><span>última medida, ${corta(u.d)}</span></div>${dif == null ? '' : `<div><div class="cifra">${dif > 0 ? '+' : ''}${L.num(dif)}</div><span>cm desde el ${corta(l[0].d)}</span></div>`}</div>
      ${grafico('Cintura en centímetros', l.map(c => ({ d: c.d, v: c.cm })), { u: 'cm', meta: ref, metaTxt: 'Referencia' })}
      ${ref ? `<p class="tenue chico">${u.cm < ref ? 'Estás dentro de la referencia' : 'La referencia es'}: menos de ${L.num(ref)} cm, la mitad de tu estatura.</p>` : ''}`
    : '<p class="tenue">Es la mejor señal de la grasa del abdomen: puede bajar aunque el peso no se mueva.</p>'}
    <button class="btn ancho" data-a="cintura">Anotar cintura</button>
    ${u ? `<details><summary>Ver medidas</summary><table><tr><th>Fecha</th><th>Cintura</th><th></th></tr>${[...l].reverse().map(c => `<tr><td>${corta(c.d)}</td><td>${L.num(c.cm)} cm</td><td><button class="link peligro" data-a="borracintura" data-v="${c.d}">Borrar</button></td></tr>`).join('')}</table></details>` : ''}`
}
function vImc(kg) {
  if (!altura()) return '<button class="link" data-a="tab" data-v="ajustes">Agrega tu estatura para ver tu IMC</button>'
  const i = L.imc(kg, altura())
  return `<div class="nota"><b>IMC ${L.num(i.v)}, ${i.rango}</b><p class="tenue chico">Normal: 18,5 a 24,9. Sale del peso y la estatura, así que no distingue grasa de músculo.</p></div>`
}

// ── Pantalla: Hoy ──
function vHoy() {
  if (S.active) return vSesion()
  const hoy = new Date().getDay(), d = diaDe(ui.dow), ok = hechasSemana()
  const tira = `<div class="dias">${SEMANA.map(n => `<button data-a="dia" data-v="${n}" aria-pressed="${n === ui.dow}" aria-label="${DIAS[n]}${ok.has(n) ? ', hecho' : ''}" class="${n === hoy ? 'hoy' : ''} ${diaDe(n)?.exs.length ? '' : 'descanso'}">${DIAS[n].slice(0, 2)}${ok.has(n) ? '<i>✓</i>' : ''}</button>`).join('')}</div>`
  if (!d?.exs.length) {
    const sig = [1, 2, 3, 4, 5, 6, 7].map(i => diaDe((ui.dow + i) % 7)).find(x => x?.exs.length)
    return `${cabecera('Descanso')}${tira}${barraSemana()}${lineaMeta()}${lineaRacha()}${lineaSueno()}${lineaCintura()}<p style="margin-top:20px">El músculo ${baja() ? 'se recupera' : 'crece'} mientras descansas. Come ${conPlan() ? 'tu plan completo' : 'bien'} y duerme 7 a 9 horas.</p>
      ${sig ? `<button class="btn ancho" data-a="dia" data-v="${sig.dow}">Ver ${DIAS[sig.dow].toLowerCase()}: ${esc(sig.name.toLowerCase())}</button>` : ''}${instalar()}`
  }
  return `${cabecera(d.name)}${tira}${barraSemana()}${lineaMeta()}${lineaRacha()}${lineaSueno()}${lineaCintura()}
    ${ok.has(d.dow) ? '<button class="btn ancho" data-a="empezar">Repetir entrenamiento</button>' : ''}
    <h2>${plural(d.exs.length, 'ejercicio', 'ejercicios')}</h2><p class="tenue chico">Toca uno para ver cómo se hace.</p>
    <ul class="lista">${d.exs.map(e => {
      const u = L.ultimaVez(S.sessions, e.id, d.dow), p = L.planificar(e, u)
      return `<li><button class="item" data-a="guia" data-v="${esc(e.name)}" aria-label="Ver cómo se hace ${esc(e.name)}">${mini(e)}<span style="flex:1"><b>${esc(e.name)}</b><span class="tenue chico">${rango(e)}</span></span>
        <span class="dato chico ${p.sube ? 'sube' : 'tenue'}">${!u ? 'Primera vez' : p.sube ? `↑ ${serieTxt(e, p.sets[0])}` : esc(ultimaTxt(u))}</span></button></li>`
    }).join('')}</ul>${instalar()}`
}
const instalar = soloApp => (nube.token || soloApp ? '' : '<div class="nota chico"><b>Guarda tus datos en el servidor</b><p>Conéctate con tu clave para no perderlos.</p><button class="btn ancho" data-a="tab" data-v="ajustes">Ir a conectar</button></div>') + (esMovil ? '' : `<div class="nota chico"><b>Instálala antes de empezar</b><p>En iPhone: Compartir, “Agregar a inicio”. En Android: menú del navegador, “Instalar”. Usa siempre ese ícono: lo que anotes en el navegador puede no aparecer en la app instalada.</p></div>`)

// ── Fuego: acompaña el entrenamiento y los descansos ──
const LLAMA = 'M20 0C24 14 38 20 38 38C38 52 30 60 20 60C10 60 2 52 2 38C2 28 8 24 10 15C14 20 15 23 16 27C20 20 21 10 20 0Z'
const llama = (estilo = '', clase = '') => `<svg class="llama ${clase}" style="${estilo}" viewBox="0 0 40 60" aria-hidden="true"><path class="l1" d="${LLAMA}"/><g transform="translate(6.6 19.8) scale(.67)"><path class="l2" d="${LLAMA}"/></g><g transform="translate(12 36) scale(.4)"><path class="l3" d="${LLAMA}"/></g></svg>`
const fogata = () => `<div class="fogata" aria-hidden="true">${[30, 44, 36, 54, 40, 58, 42, 52, 34, 46, 30].map((h, i) => llama(`left:${i * 9.3 - 2}%;height:${h}px;--r:${-(i * 37 % 11) / 10}s`)).join('')}${[8, 23, 41, 58, 74, 90].map((x, i) => `<i style="left:${x}%;--r:${-i * .43}s"></i>`).join('')}</div>`

// ── Pantalla: sesión ──
function vSesion() {
  const a = S.active, tot = a.exs.reduce((n, e) => n + e.sets.length, 0), ok = a.exs.reduce((n, e) => n + L.hechas(e).length, 0)
  const lista = e => L.hechas(e).length === e.sets.length, aviva = ui.aviva
  ui.aviva = false
  return `<div class="fila entre"><div><b>${esc(a.name)}</b><span class="tenue chico" style="display:block">${ok} de ${tot} series</span></div>
      <div class="fila" style="gap:8px">${llama(`--f:${(.7 + .5 * ok / tot).toFixed(2)}`, aviva ? 'aviva' : '')}<span class="cifra" id="reloj" aria-label="Tiempo de sesión"></span><button class="btn" data-a="terminar">Terminar</button></div></div>
    <progress max="${tot}" value="${ok}" aria-label="Series completadas"></progress>
    <div class="tira">${a.exs.map((e, i) => { const g = L.guia(e.name); return `<button data-a="abrir" data-v="${i}" aria-current="${i === ui.ej}" aria-label="${esc(e.name)}, ${L.hechas(e).length} de ${e.sets.length} series" class="${lista(e) ? 'ok' : ''}">${g ? `<img src="${g.fotos.at(-1)}" alt="">` : ''}<span>${lista(e) ? '✓' : `${L.hechas(e).length}/${e.sets.length}`}</span></button>` }).join('')}</div>
    ${ui.ej == null ? '<h1 style="margin-top:28px">Completo</h1><p style="margin-top:12px">Marcaste todas las series. Termina para guardar el entrenamiento, o toca un ejercicio para revisarlo.</p>' : vEjercicio(a.exs[ui.ej], !ok)}
    <button class="link peligro centro" data-a="descartar">Descartar entrenamiento</button>`
}
function vEjercicio(e, primero) {
  const j = Math.min(ui.serie, e.sets.length - 1), s = e.sets[j], u = L.ultimaVez(S.sessions, e.id, S.active.dow), seg = e.unit === 'seg'
  const ajuste = (k, et, v, paso) => `<div class="ajuste"><label for="in-${k}">${et}</label>
    <input id="in-${k}" data-c="${k}" inputmode="${k === 'w' ? 'decimal' : 'numeric'}" value="${v == null ? '' : L.num(v)}" placeholder="–" autocomplete="off" enterkeyhint="done">
    <div class="mm"><button data-a="mas" data-k="${k}" data-v="${-paso}" aria-label="Bajar ${et}">−</button><button data-a="mas" data-k="${k}" data-v="${paso}" aria-label="Subir ${et}">+</button></div></div>`
  return `<section class="abierto"><div class="fila entre"><h2>${esc(e.name)}</h2><button class="ver" data-a="guia" data-v="${esc(e.name)}">${ICONO.play}Ver cómo</button></div>
    <p class="chico tenue">${rango(e)}. ${u ? `La última vez: ${esc(ultimaTxt(u))}` : cardio(e) ? 'Ve a un ritmo en que puedas hablar en frases cortas.' : seg ? 'Para cuando pierdas la postura.' : e.kind === 'corporal' ? 'Primera vez: termina pudiendo hacer 1 a 3 más.' : 'Primera vez: elige un peso que te deje 1 a 3 repeticiones de sobra.'}</p>
    ${e.sube ? `<p class="chico sube">↑ Completaste el máximo la última vez: ${e.kind === 'asistido' ? 'te toca menos ayuda' : e.kind === 'corporal' ? 'te toca un poco más' : 'te toca subir de peso'}.</p>` : ''}
    ${primero ? '<button class="btn ancho" data-a="calentar">Calentar 8 min</button>' : ''}
    <div class="fila entre cuantas" ${cardio(e) ? 'hidden' : ''}><span class="chico tenue">Series</span><span class="fila">${e.sets.length > 1 && !e.sets.at(-1).done ? '<button data-a="menosserie" aria-label="Quitar la última serie">−</button>' : ''}<button data-a="otraserie" aria-label="Agregar una serie">+</button></span></div>
    <div class="series">${e.sets.map((x, n) => `<button data-a="serie" data-v="${n}" class="${x.done ? 'ok' : ''}" aria-current="${n === j}" aria-label="Serie ${n + 1}, ${serieTxt(e, x)}${x.done ? ', hecha' : ''}">${x.done ? '✓ ' : ''}${serieTxt(e, x)}</button>`).join('')}</div>
    <div class="ajustes ${e.kind === 'corporal' ? 'uno' : ''}">${e.kind === 'corporal' ? '' : ajuste('w', PESO_DE[e.kind], s.w, e.step)}${ajuste('r', cardio(e) ? 'minutos' : seg ? 'segundos' : 'repeticiones', cardio(e) ? Math.round(s.r / 6) / 10 : s.r, cardio(e) ? 60 : seg ? 5 : 1)}</div>
    ${e.kind === 'barra' ? `<div id="discos">${barraPeso(s.w)}</div>` : ''}
    <div class="fila entre descanso"><button class="link" data-a="descansar">Descansar ahora</button>
      <span class="fila"><button class="link" data-a="rest" data-v="-15" aria-label="Quitar 15 segundos al descanso">−15 s</button><span class="chico">${L.reloj(e.rest)}</span><button class="link" data-a="rest" data-v="15" aria-label="Sumar 15 segundos al descanso">+15 s</button></span></div></section>`
}

// ── Pantalla: Progreso ──
function vProgreso() {
  const ids = new Map()
  S.sessions.forEach(s => s.exs.forEach(e => { if (L.hechas(e).length) ids.set(e.id, e.name) }))
  S.routine.forEach(d => d.exs.forEach(e => { if (ids.has(e.id)) ids.set(e.id, e.name) }))
  if (!ids.has(ui.graf)) ui.graf = [...ids.keys()][0]
  const pr = L.promedios(S.body), r = pr.length ? L.ritmo(S.body, baja()) : null
  const cuerpo = `${vCintura()}<h2>Peso e IMC</h2>${vMeta()}
    ${pr.length ? `<div class="cifras"><div><div class="cifra">${L.num(pr.at(-1).kg, 1)} kg</div><span>promedio de la semana</span></div>${r ? `<div><div class="cifra">${r.kg > 0 ? '+' : ''}${L.num(r.kg)}</div><span>kg por semana${!conPlan() ? '' : baja() ? ' (ideal −0,25 a −0,75)' : ' (meta 0,15 a 0,3)'}</span></div>` : ''}</div>
      ${grafico('Peso corporal, promedio semanal', pr.map(p => ({ d: p.semana, v: p.kg, et: `Semana del ${corta(p.semana)}` })), { u: 'kg', sueltos: S.body.map(b => ({ d: b.d, v: b.kg })), meta: S.perfil?.objetivo?.kg })}
      <p class="clave"><span><i></i>Promedio semanal</span><span><i class="p"></i>Cada pesaje</span></p>${vImc(pr.at(-1).kg)}` : ''}
    ${!r ? '<p class="tenue chico">Con 2 semanas de pesajes verás a qué ritmo cambia.</p>' : !conPlan() ? '' : `<div class="nota">${(baja() ? {
      nada: '<b>No has bajado en 2 semanas o más.</b><p>Revisa las porciones de pan, arroz, papas y aceite, y camina 20 minutos más al día. No te saltes comidas.</p>',
      lento: '<b>Bajas, pero lento.</b><p>Vas bien. Revisa las porciones y lo que comes fuera del plan.</p>',
      meta: '<b>Vas a buen ritmo.</b><p>Mantén las comidas como están.</p>',
      rapido: '<b>Bajas demasiado rápido.</b><p>Así también se pierde músculo. Agrega 1 fruta y 1 yogur al día.</p>' } : {
      nada: `<b>No has subido en 2 semanas o más.</b><p>Agrega 30 g de maní y 1 plátano al día.</p>${S.extra ? '<p class="tenue chico">Ya está en tu plan. Si sigues igual, suma otra porción.</p>' : '<button class="btn ancho" data-a="extra">Agregar al plan de comidas</button>'}`,
      lento: '<b>Subes, pero más lento que la meta.</b><p>Revisa si estás completando todas las comidas.</p>',
      meta: '<b>Vas en la meta.</b><p>Mantén las comidas como están.</p>',
      rapido: '<b>Subes más rápido que la meta.</b><p>Si se repite otra semana, baja un poco las porciones.</p>' })[r.estado]}</div>`}
    <form data-f="peso" class="fila" style="align-items:end"><label class="campo" style="flex:1">Peso de hoy, en ayunas (kg)<input name="kg" inputmode="decimal" required autocomplete="off" placeholder="0,0"></label><button class="btn pri">Guardar</button></form>
    <p class="tenue chico" style="margin-top:8px">Pésate 3 mañanas por semana.</p>
    ${S.body.length ? `<details><summary>Ver pesajes</summary><table><tr><th>Fecha</th><th>Peso</th><th></th></tr>${[...S.body].reverse().map(b => `<tr><td>${corta(b.d)}</td><td>${L.num(b.kg)} kg</td><td><button class="link peligro" data-a="borrapeso" data-v="${b.d}">Borrar</button></td></tr>`).join('')}</table></details>` : ''}`
  if (!ids.size) return `<h1>Progreso</h1>${cuerpo}${vSueno()}<h2>Fuerza</h2><p class="tenue">Termina tu primer entrenamiento y aquí verás cómo suben tus pesos.</p>`
  const sr = L.serieDe(S.sessions, ui.graf), fin = sr.at(-1), k = fin.kind, enMin = k === 'corporal' && fin.unit === 'seg' && fin.v >= 300, u = k !== 'corporal' ? 'kg' : enMin ? 'min' : fin.unit === 'seg' ? 's' : 'reps'
  if (enMin) sr.forEach(x => { x.v = Math.round(x.v / 6) / 10 })
  const vs = sr.map(x => x.v), mejor = k === 'asistido' ? Math.min(...vs) : Math.max(...vs), rms = sr.map(x => x.rm).filter(Boolean)
  return `<h1>Progreso</h1>${baja() ? cuerpo : ''}<h2 style="margin-top:20px">Fuerza</h2>
    <select class="sel" data-c="graf" aria-label="Ejercicio">${[...ids].map(([id, n]) => `<option value="${esc(id)}" ${id === ui.graf ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
    <div class="cifras"><div><div class="cifra">${L.num(mejor)} ${u}</div><span>${k === 'asistido' ? 'menor ayuda usada' : 'tu récord'}</span></div>
      ${rms.length ? `<div><div class="cifra">${L.num(Math.max(...rms), 0)} kg</div><span>máximo estimado a 1 repetición</span></div>` : ''}</div>
    ${grafico(`${ids.get(ui.graf)}, mejor marca por sesión`, sr.map(x => ({ d: x.date, v: x.v })), { u })}
    <p class="tenue chico">Mejor marca de cada sesión${k === 'asistido' ? '. Aquí bajar es progresar' : ''}.</p>
    <details><summary>Ver series</summary><table><tr><th>Fecha</th><th>Series</th></tr>${[...sr].reverse().map(x => `<tr><td>${corta(x.date)}</td><td>${x.sets.map(s => serieTxt(x, s)).join(', ')}</td></tr>`).join('')}</table></details>
    ${baja() ? '' : cuerpo}${vSueno()}<h2>Entrenamientos</h2><ul class="lista">${[...S.sessions].sort((a, b) => b.start - a.start).slice(0, 30).map(s => `<li><button class="item" data-a="versesion" data-v="${s.id}"><span><b>${esc(s.name)}</b><span class="tenue chico">${DIAS[L.fecha(s.date).getDay()]} ${corta(s.date)}</span></span><span class="dato tenue chico">${Math.round((s.end - s.start) / 6e4)} min<br>${L.num(L.volumen(s), 0)} kg movidos</span></button></li>`).join('')}</ul>`
}

// ── Pantalla: Comida ──
function vComida() {
  const plan = S.perfil?.comidas ? S.perfil.comidas : S.extra ? [...L.COMIDAS, L.COMIDA_EXTRA] : L.COMIDAS, ok = S.meals[L.ymd()] || []
  const suma = (k, l) => l.reduce((a, c) => a + c[k], 0), com = plan.filter(c => ok.includes(c.id))
  const tk = suma('kcal', plan), tp = suma('prot', plan), k = suma('kcal', com), p = suma('prot', com)
  return `<h1>Comida</h1><div class="cifras"><div style="flex:1"><div class="cifra">${L.num(k)}</div><span>de ${L.num(tk)} kcal</span><progress max="${tk}" value="${k}" aria-label="Calorías"></progress></div>
      <div style="flex:1"><div class="cifra">${p} g</div><span>de ${tp} g de proteína</span><progress max="${tp}" value="${p}" aria-label="Proteína"></progress></div></div>
    <ul class="lista">${plan.map(c => `<li><label class="check"><input type="checkbox" data-c="comida" value="${c.id}" ${ok.includes(c.id) ? 'checked' : ''}><span><b>${esc(c.name)}</b><br><span class="tenue chico">${esc(c.que)}</span></span><span class="dato tenue chico">${c.kcal} kcal<br>${c.prot} g</span></label></li>`).join('')}</ul>
    ${S.extra && !S.perfil?.comidas ? '<button class="link" data-a="extra">Quitar el extra del plan</button>' : ''}
    <h2>Cambios equivalentes</h2><p><b>Pollo o carne:</b> pescado, atún, pavo o cerdo magro.</p><p><b>Arroz o papas:</b> fideos, quinoa o choclo.</p><p><b>Legumbres:</b> porotos o lentejas al almuerzo, 2 o 3 veces por semana.</p>${baja() ? '<p><b>Si quedas con hambre:</b> suma ensalada o verduras, no achiques las comidas.</p>' : ''}
    <p class="tenue chico">Los valores son estimados. Sirve igual para días de entrenamiento y de descanso. La lista se reinicia cada día.</p>`
}

// ── Pantalla: Rutina ──
function vRutina() {
  const dow = ui.editDia ?? (diaDe(ui.dow) ? ui.dow : S.routine[0].dow), d = diaDe(dow)
  ui.editDia = dow
  return `<h1>Rutina</h1><div class="dias" style="margin-top:20px">${SEMANA.map(n => `<button data-a="editdia" data-v="${n}" aria-pressed="${n === dow}" aria-label="${DIAS[n]}" class="${diaDe(n)?.exs.length ? '' : 'descanso'}">${DIAS[n].slice(0, 2)}</button>`).join('')}</div>
    ${d ? `<label class="campo">Nombre del ${DIAS[dow].toLowerCase()}<input data-c="nombredia" value="${esc(d.name)}" maxlength="30"></label>` : `<p>${DIAS[dow]} es día de descanso. Agrega un ejercicio para entrenar ese día.</p>`}
    <ul class="lista">${(d?.exs || []).map((e, i) => `<li><button class="item" data-a="editar" data-v="${i}"><span><b>${esc(e.name)}</b><span class="tenue chico">${rango(e)}, descanso ${L.reloj(e.rest)}</span></span><span class="link">Editar</span></button></li>`).join('')}</ul>
    <button class="btn ancho" data-a="editar" data-v="-1">Agregar ejercicio</button>
`
}

// ── Pantalla: Ajustes ──
function vAjustes() {
  return `<button class="link" data-a="tab" data-v="hoy">Volver a hoy</button><h1>Ajustes</h1>
    <h2>Cuenta</h2><div id="nube">${vNube()}</div>
    <h2>Tus datos</h2><label class="campo">Estatura (cm), para tu IMC<input data-c="altura" inputmode="numeric" placeholder="Ej: 170" value="${altura() ? L.num(altura()) : ''}"></label>
    <h2>Entrenamiento</h2><label class="campo">Peso de la barra (kg)<input data-c="barra" inputmode="decimal" value="${L.num(S.barKg)}"></label>
    <label class="check"><input type="checkbox" data-c="sonido" ${S.sound ? 'checked' : ''}><span><b>Sonido al terminar el descanso</b><br><span class="tenue chico">Suena con la app abierta. En iPhone, quita el modo silencio.</span></span></label>
    <h2>Respaldo</h2><p class="tenue">${nube.token ? '' : 'Tus datos están solo en este celular. '}${S.backup ? `Último respaldo: ${corta(L.ymd(new Date(S.backup)))}.` : 'Aún no tienes un respaldo.'}</p>
    <button class="btn ancho" data-a="exportar">Exportar respaldo</button><button class="btn ancho" data-a="importar">Restaurar un respaldo</button>
    <p class="tenue chico" style="margin-top:24px">Consulta a un médico antes de empezar si tienes alguna enfermedad o lesión, o si has bajado de peso sin buscarlo.</p>`
}

const VISTAS = { hoy: ['Hoy', vHoy], premios: ['', vPremios], ajustes: ['', vAjustes], progreso: ['Progreso', vProgreso], comida: ['Comida', vComida], rutina: ['Rutina', vRutina] }
function pintar() {
  const f = document.activeElement?.dataset?.a ? `[data-a="${document.activeElement.dataset.a}"][data-v="${document.activeElement.dataset.v ?? ''}"]${document.activeElement.dataset.k ? `[data-k="${document.activeElement.dataset.k}"]` : ''}` : null
  if (ui.tab === 'comida' && !conPlan()) ui.tab = 'hoy'
  $('#app').innerHTML = nuevo() ? vBienvenida() : VISTAS[ui.tab][1]()
  $('#tabs').innerHTML = Object.entries(VISTAS).filter(([k, [n]]) => n && (k !== 'comida' || conPlan())).map(([k, [n]]) => `<button data-a="tab" data-v="${k}" ${k === (VISTAS[ui.tab][0] ? ui.tab : 'hoy') ? 'aria-current="page"' : ''}>${ICONO[k]}${n}</button>`).join('')
  $('#tabs').hidden = nuevo()
  const t = $('.tira'), ta = $('.tira [aria-current=true]')
  if (ta) t.scrollLeft = ta.offsetLeft - (t.clientWidth - ta.offsetWidth) / 2
  if (f) document.querySelector(f)?.focus({ preventScroll: true })
  pintarCrono(); tic(); avisarRutina()
}

// ── Temporizador (por hora de término: sobrevive a recargas y pantalla apagada) ──
function iniciarTimer(kind, seg, label, extra = {}) {
  S.timer = { kind, label, total: seg, end: Date.now() + seg * 1000, sonado: false, ...extra }
  guardar(); pintarCrono(); tic()
}
function parar() { S.timer = null; guardar(); pintarCrono() }
// Zona fija sobre el menú: siempre muestra lo siguiente que toca hacer
function pintarCrono() {
  const t = S.timer, c = $('#crono'), a = S.active, corre = t && !t.sonado
  if (nuevo()) { c.hidden = true; c.innerHTML = ''; return }
  c.className = corre ? 'arde' : t ? 'accion fin' : 'accion'
  if (corre) {
    const botones = t.kind === 'plancha' ? '<button data-a="soltar">Parar</button>'
      : '<button data-a="mover" data-v="-15" aria-label="Quitar 15 segundos">−15</button><button data-a="mover" data-v="15" aria-label="Sumar 15 segundos">+15</button><button data-a="saltar">Saltar</button>'
    c.innerHTML = `${fogata()}<div class="avance"></div><div class="dentro"><div><p id="cl"></p><div class="cifra" id="cn"></div></div><div class="fila" style="gap:8px">${botones}</div></div>`
    c.hidden = false
    return
  }
  const d = diaDe(ui.dow), btn = (accion, txt, extra = '') => `<button class="btn pri grande" data-a="${accion}" ${extra}>${txt}</button>`
  let h = ''
  if (a && ui.tab !== 'hoy') h = btn('tab', 'Volver al entrenamiento', 'data-v="hoy"')
  else if (a && ui.ej == null) h = btn('terminar', 'Terminar entrenamiento')
  else if (a) {
    const e = a.exs[ui.ej], j = Math.min(ui.serie, e.sets.length - 1), s = e.sets[j]
    h = s.done ? `<button class="btn grande" data-a="lista">Desmarcar serie ${j + 1}</button>`
      : e.unit === 'seg' ? `${btn('aguantar', `Cronometrar ${dur(s.r)}`)}<button class="btn grande" data-a="lista" style="flex:0 0 auto">${cardio(e) ? 'Ya lo hice' : 'Ya la hice'}</button>` : btn('lista', `Serie ${j + 1} lista`)
  } else if (ui.tab === 'hoy' && d?.exs.length && !hechasSemana().has(ui.dow)) h = btn('empezar', 'Empezar entrenamiento')
  c.hidden = !h
  c.innerHTML = `${t ? '<p id="cl"></p>' : ''}<div class="dentro">${h}</div>`
}
let ultimoSeg = null
function tic() {
  if (S.active && $('#reloj')) $('#reloj').textContent = L.reloj((Date.now() - S.active.start) / 1000)
  const t = S.timer
  if (!t || !$('#cl')) return
  let q = (t.end - Date.now()) / 1000
  if (q > 0) {
    const prep = t.kind === 'plancha' && q > t.total, n = Math.ceil(prep ? q - t.total : q)
    $('#cn').textContent = L.reloj(n); $('#cl').textContent = prep ? 'Prepárate' : t.label
    $('#crono .avance').style.transform = `scaleX(${Math.min(1, q / t.total)})`
    if (n !== ultimoSeg && n <= 3) pito(660, .09)
    ultimoSeg = n
    return
  }
  if (!t.sonado) {
    t.sonado = true; pito(990, .5); navigator.vibrate?.([200, 100, 200])
    if (t.kind === 'plancha') { completarPlancha(t.total); return }
    guardar(); pintarCrono()
  }
  if (q < -600) return parar()
  $('#cl').textContent = t.kind === 'calentamiento' ? 'Calentamiento listo' : `Descanso terminado hace ${L.reloj(-q)}`
}
function completarPlancha(seg) {
  const { ej: i, serie: j } = S.timer
  S.timer = null
  const s = S.active?.exs[i]?.sets[j]
  if (!s || seg < 1) { guardar(); return pintar() }
  s.r = seg; ui.ej = i; ui.serie = j
  marcar()
}

let ac
function audio() {
  if (!S?.sound) return
  try {
    // "ambient" convive con la música que esté sonando
    if (navigator.audioSession) navigator.audioSession.type = 'ambient'
    ac ||= new (window.AudioContext || window.webkitAudioContext)()
    if (ac.state !== 'running') ac.resume()
  } catch { /* sin audio */ }
}
function pito(hz, dur) {
  if (!S.sound || !ac) return
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime
  o.frequency.value = hz; g.gain.setValueAtTime(.4, t); g.gain.exponentialRampToValueAtTime(.001, t + dur)
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur)
}
let bloqueo
async function pantalla() {
  if (!S.active) { bloqueo?.release().catch(() => {}); bloqueo = null; return }
  if (document.hidden || (bloqueo && !bloqueo.released)) return
  try { bloqueo = await navigator.wakeLock?.request('screen') } catch { /* no disponible */ }
}

// ── Sesión ──
function marcar() {
  const e = S.active.exs[ui.ej], s = e.sets[ui.serie]
  if (s.done) { s.done = false; delete s.t; guardar(); return pintar() }
  if (e.kind !== 'corporal' && s.w == null) { avisar('Escribe el peso de esta serie.'); $('#in-w')?.focus(); return }
  if (!s.r) { avisar('Escribe las repeticiones.'); $('#in-r')?.focus(); return }
  ui.aviva = true; s.done = true; s.t = Date.now()
  // El peso de la primera serie se copia a las que aún no tienen
  e.sets.forEach(x => { if (!x.done && x.w == null) x.w = s.w })
  const sig = e.sets.findIndex(x => !x.done), falta = S.active.exs.some(x => x.sets.some(y => !y.done))
  if (sig >= 0) ui.serie = sig
  else {
    const n = S.active.exs.length, prox = Array.from({ length: n }, (_, i) => (ui.ej + 1 + i) % n).find(i => S.active.exs[i].sets.some(y => !y.done))
    abrirEj(prox ?? null)
  }
  if (falta) iniciarTimer('descanso', e.rest, sig >= 0 ? 'Descanso' : `Descanso. Sigue ${S.active.exs[ui.ej].name.toLowerCase()}`)
  else S.timer = null
  guardar(); pintar()
  if (sig < 0) scrollTo(0, 0)
}
const pendiente = () => { const i = S.active.exs.findIndex(e => e.sets.some(s => !s.done)); return i < 0 ? null : i }
function abrirEj(i) { ui.ej = i; ui.serie = i == null ? 0 : Math.max(0, S.active.exs[i].sets.findIndex(x => !x.done)) }

function terminar() {
  const a = S.active, ult = Math.max(...a.exs.flatMap(e => L.hechas(e).map(s => s.t || 0)))
  // Si se olvidó cerrar la sesión, cuenta hasta la última serie
  a.end = Date.now() - ult > 18e5 ? ult : Date.now()
  a.exs = a.exs.filter(e => L.hechas(e).length)
  const rec = L.records(a, S.sessions), tenia = new Set(misPremios().filter(p => p.listo).map(p => p.id))
  S.sessions.push(a); S.active = null; S.timer = null
  ui.nuevo = a.dow; ui.dow = a.dow; ui.tab = 'hoy'; ui.ej = null
  guardar(); pantalla(); pintar(); scrollTo(0, 0)
  const viejo = !nube.token && Date.now() - (S.backup || S.created) > 12096e5
  const nuevos = misPremios().filter(p => p.listo && !tenia.has(p.id)), r = miRacha()
  dialogo(`<h1>Listo</h1><div class="cifras"><div><div class="cifra">${Math.max(1, Math.round((a.end - a.start) / 6e4))} min</div><span>duración</span></div><div><div class="cifra">${L.num(L.volumen(a), 0)} kg</div><span>movidos en total</span></div><div><div class="cifra">${r.dias}</div><span>de racha</span></div></div>
    ${nuevos.length ? `<h3>${nuevos.length === 1 ? 'Ganaste un premio' : `Ganaste ${nuevos.length} premios`}</h3><ul class="medallas">${nuevos.map(p => `<li><button data-a="compartir" data-v="${p.id}" aria-label="Compartir ${p.name}">${discoSvg(p)}<b>${p.name}</b></button></li>`).join('')}</ul>` : ''}
    ${rec.length ? `<h3>${rec.length === 1 ? 'Nuevo récord' : 'Nuevos récords'}</h3><ul class="lista">${rec.map(r => { const m = r.v >= 300 && r.ex.unit === 'seg', u = r.ex.kind !== 'corporal' ? 'kg' : m ? 'min' : r.ex.unit === 'seg' ? 's' : 'reps', f = x => L.num(m ? Math.round(x / 6) / 10 : x); return `<li class="item"><b>${esc(r.ex.name)}</b><span class="sube">${f(r.antes)} a ${f(r.v)} ${u}</span></li>` }).join('')}</ul>` : ''}
    <button class="btn ancho" data-a="compartir" data-v="sesion:${a.id}">Compartir entrenamiento</button>
    ${viejo ? '<p>Hace más de 2 semanas que no respaldas tus datos.</p><button class="btn ancho" data-a="exportar">Exportar respaldo</button>' : ''}<button class="btn pri ancho" data-a="cerrar">Cerrar</button>`)
}

async function entrar({ token, usuario }) {
  if (S.usuario && S.usuario !== usuario) {
    persistir()
    S = { ...inicial(), ...await leer(clave(usuario)) }
    ui.ej = null; ui.graf = null; ui.editDia = null
    if (S.active) abrirEj(pendiente())
  }
  S.usuario = usuario; S.sinClave = false; ui.tab = 'hoy'
  if (!esMartin()) S.body = S.body.filter(b => !b.ejemplo)
  nube.token = token; nube.estado = ''; nube.visto = null; nube.cuando = null
  persistir(); pantalla(); pintar(); await sincronizar(); pintar()
  if (nube.estado || $('#noti').hidden) avisar(nube.estado || `Hola, ${Nombre(usuario)}. Tus datos están en el servidor.`)
}

// ── Diálogos ──
function dialogo(html) { const d = $('#dlg'); d.innerHTML = html; if (!d.open) d.showModal(); if (!d.querySelector('[autofocus]')) d.focus(); d.scrollTop = 0 }
let alConfirmar
function confirmar(titulo, texto, boton, fn) {
  alConfirmar = fn
  dialogo(`<h3>${titulo}</h3><p class="tenue" style="margin-top:6px">${texto}</p><button class="btn pri ancho" data-a="confirmar">${boton}</button><button class="btn ancho" data-a="cerrar">Volver</button>`)
}
function editor(i) {
  const e = i >= 0 ? diaDe(ui.editDia).exs[i] : { name: '', sets: 3, min: 8, max: 12, rest: 75, step: 2.5, kind: 'maquina', unit: 'reps' }
  const c = (n, et, v, m = 'numeric') => `<label class="campo">${et}<input name="${n}" inputmode="${m}" value="${typeof v === 'number' ? L.num(v).replace('.', '') : esc(v)}" required autocomplete="off"></label>`
  dialogo(`<form data-f="ejercicio" data-v="${i}"><h3>${i >= 0 ? 'Editar ejercicio' : 'Agregar ejercicio'}</h3>
    <label class="campo">Nombre<input name="name" value="${esc(e.name)}" maxlength="50" required autocomplete="off"></label>
    <div class="dos">${c('sets', 'Series', e.sets)}${c('rest', 'Descanso (segundos)', e.rest)}${c('min', 'Mínimo', e.min)}${c('max', 'Máximo', e.max)}
    <label class="campo">Se mide en<select name="unit"><option value="reps">Repeticiones</option><option value="seg" ${e.unit === 'seg' ? 'selected' : ''}>Segundos</option></select></label>${c('step', 'Subir de a (kg)', e.step, 'decimal')}</div>
    <label class="campo">Tipo<select name="kind">${Object.entries(TIPOS).map(([k, n]) => `<option value="${k}" ${k === e.kind ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <button class="btn pri ancho">Guardar ejercicio</button>
    ${i >= 0 ? `<div class="fila"><button type="button" class="btn ancho" data-a="orden" data-v="${i}" data-k="-1">Subir en la lista</button><button type="button" class="btn ancho" data-a="orden" data-v="${i}" data-k="1">Bajar en la lista</button></div><button type="button" class="link peligro" data-a="quitar" data-v="${i}">Quitar de este día</button>` : ''}
    <button type="button" class="btn ancho" data-a="cerrar">Volver</button></form>`)
}

async function exportar() {
  const f = new File([JSON.stringify({ ...S, active: null, timer: null })], `mi-rutina-${L.ymd()}.json`, { type: 'application/json' })
  try {
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] })
    else { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4) }
    S.backup = Date.now(); guardar(); avisar('Respaldo exportado.'); if (ui.tab === 'rutina') pintar()
  } catch (e) { if (e.name !== 'AbortError') avisar('No se pudo exportar. Inténtalo de nuevo.') }
}

// ── Acciones ──
const A = {
  tab(v) { ui.tab = v; pintar(); scrollTo(0, 0) },
  dia(v) { ui.dow = +v; pintar() },
  editdia(v) { ui.editDia = +v; pintar() },
  empezar() {
    const d = diaDe(ui.dow)
    S.active = { id: String(Date.now()), date: L.ymd(), dow: d.dow, name: d.name, plan: planDias(), start: Date.now(), end: null,
      exs: d.exs.map(e => ({ ...e, ...L.planificar(e, L.ultimaVez(S.sessions, e.id, d.dow)) })) }
    navigator.storage?.persist?.()
    abrirEj(0); guardar(); pantalla(); pintar(); scrollTo(0, 0)
  },
  calentar() { iniciarTimer('calentamiento', 480, 'Calentamiento') },
  abrir(v) { abrirEj(+v); pintar(); scrollTo(0, 0) },
  sinclave() { S.sinClave = true; guardar(); pintar() },
  menosserie() { const e = S.active.exs[ui.ej]; e.sets.pop(); ui.serie = Math.min(ui.serie, e.sets.length - 1); guardar(); pintar() },
  serie(v) { ui.serie = +v; pintar() },
  otraserie() { const e = S.active.exs[ui.ej]; e.sets.push({ ...e.sets.at(-1), done: false, t: undefined }); ui.serie = e.sets.length - 1; guardar(); pintar() },
  mas(v, k) {
    const e = S.active.exs[ui.ej], s = e.sets[ui.serie], antes = s[k]
    if (k === 'w' && antes == null) s.w = e.kind === 'barra' ? S.barKg : Math.max(0, +v)
    else s[k] = Math.max(k === 'r' ? 1 : 0, Math.round((antes + +v) * 100) / 100)
    if (k === 'w') arrastrar(e, antes, s.w)
    guardar(); pintar()
  },
  lista() { marcar() },
  aguantar() { const s = S.active.exs[ui.ej].sets[ui.serie]; iniciarTimer('plancha', s.r, cardio(S.active.exs[ui.ej]) ? 'Cardio' : 'Aguanta', { end: Date.now() + (s.r + 5) * 1000, ej: ui.ej, serie: ui.serie }) },
  soltar() { const t = S.timer; completarPlancha(Math.floor(t.total - (t.end - Date.now()) / 1000)) },
  descansar() { iniciarTimer('descanso', S.active.exs[ui.ej].rest, 'Descanso') },
  rest(v) {
    const e = S.active.exs[ui.ej]; e.rest = Math.max(15, e.rest + +v)
    const def = diaDe(S.active.dow)?.exs.find(x => x.id === e.id); if (def) { def.rest = e.rest; cambioCfg() }
    guardar(); pintar()
  },
  mover(v) {
    const t = S.timer, q = Math.max(0, t.end - Date.now()) + v * 1000
    if (q <= 0) return parar()
    t.end = Date.now() + q; t.total = Math.max(t.total, q / 1000); t.sonado = false; guardar(); pintarCrono(); tic()
  },
  saltar: parar,
  terminar() {
    const t = S.active.exs.flatMap(e => e.sets), f = t.filter(s => !s.done).length
    if (f === t.length) return avisar('Marca al menos una serie, o descarta el entrenamiento.')
    f ? confirmar('¿Terminar ahora?', `Te ${f === 1 ? 'queda 1 serie' : `quedan ${f} series`} sin marcar. No se guardarán.`, 'Terminar entrenamiento', terminar) : terminar()
  },
  descartar() { confirmar('¿Descartar el entrenamiento?', 'Se borrarán las series que marcaste hoy.', 'Descartar entrenamiento', () => { S.active = null; S.timer = null; ui.ej = null; guardar(); pantalla(); pintar() }) },
  versesion(v) {
    const s = S.sessions.find(x => x.id === v)
    dialogo(`<h3>${esc(s.name)}, ${corta(s.date)}</h3><ul class="lista">${s.exs.map(e => `<li style="padding:10px 0"><b>${esc(e.name)}</b><br><span class="tenue chico">${esc(ultimaTxt({ ex: e }))}</span></li>`).join('')}</ul><button class="btn pri ancho" data-a="cerrar">Cerrar</button><button class="link peligro" data-a="borrasesion" data-v="${s.id}">Borrar entrenamiento</button>`)
  },
  borrasesion(v) { confirmar('¿Borrar este entrenamiento?', 'También saldrá de tus gráficos y récords.', 'Borrar entrenamiento', () => { borrar(`s:${v}`); S.sessions = S.sessions.filter(s => s.id !== v); guardar(); pintar() }) },
  sueno(v) { formSueno(v) },
  borrasueno(v) { borrar(`n:${v}`); S.sueno = S.sueno.filter(n => n.d !== v); guardar(); pintar() },
  vernoti() { cerrarNoti(); A.tab('rutina') },
  cerrarnoti() { cerrarNoti() },
  cintura() { formCintura() },
  borracintura(v) { borrar(`c:${v}`); S.cintura = S.cintura.filter(c => c.d !== v); guardar(); pintar() },
  borrapeso(v) { borrar(`b:${v}`); S.body = S.body.filter(b => b.d !== v); guardar(); pintar() },
  extra() { S.extra = !S.extra; cambioCfg(); guardar(); avisar(S.extra ? 'Agregado al plan de comidas.' : 'Extra quitado.'); pintar() },
  editar(v) { editor(+v) },
  orden(v, k) { const l = diaDe(ui.editDia).exs, i = +v, j = i + +k; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; cambioCfg(); guardar(); pintar(); editor(j) },
  quitar(v) { diaDe(ui.editDia).exs.splice(+v, 1); cambioCfg(); guardar(); $('#dlg').close(); pintar(); avisar('Ejercicio quitado. Su historial se conserva.') },
  exportar, importar() { $('#archivo').click() },
  guia(v) {
    const g = L.guia(v), buscar = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${v} técnica correcta`)}`
    // Sin internet quedan las fotos. YouTube exige saber qué página lo inserta (referrerpolicy)
    const video = !g ? '' : navigator.onLine
      ? `<iframe class="video" src="https://www.youtube-nocookie.com/embed/${g.video}?playsinline=1&rel=0&hl=es" title="Video: ${esc(v)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
      : '<p class="tenue chico" style="margin-top:8px">Sin internet: el video no está disponible, pero sí las fotos.</p>'
    dialogo(`<h3>${esc(v)}</h3>${g ? `${video}<p>${g.texto}</p><div class="guia ${g.fotos.length > 1 ? 'dosfotos' : ''}">${g.fotos.map((f, i) => `<img src="${f}" alt="${g.fotos.length < 2 ? 'Posición' : i ? 'Posición final' : 'Posición inicial'}" width="640" height="427">`).join('')}</div>` : '<p class="tenue" style="margin-top:8px">Este ejercicio no tiene guía. Busca un video de ejemplo.</p>'}
      <button class="btn pri ancho" data-a="cerrar">Cerrar</button><a class="link" href="${buscar}" target="_blank" rel="noopener">${g ? 'Buscar otro video' : 'Buscar video'} en YouTube</a>`)
  },
  async compartir(v) {
    foto4ig = await imagen(v)
    const url = URL.createObjectURL(foto4ig)
    dialogo(`<h3>Compartir</h3><img class="previa" src="${url}" alt="Imagen que se compartirá"><button class="btn pri ancho" data-a="enviar">${navigator.canShare?.({ files: [foto4ig] }) ? 'Compartir imagen' : 'Descargar imagen'}</button><p class="tenue chico" style="margin-top:8px">En el celular elige Instagram y luego Historia.</p><button class="btn ancho" data-a="cerrar">Cerrar</button>`)
    $('.previa').onload = () => URL.revokeObjectURL(url)
  },
  // La imagen ya está lista: el navegador solo deja compartir justo después del toque
  async enviar() {
    if (navigator.canShare?.({ files: [foto4ig] })) {
      try { return await navigator.share({ files: [foto4ig] }) } catch (e) { if (e.name === 'AbortError') return }
    }
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(foto4ig), download: foto4ig.name }); a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1e4); avisar('Imagen descargada. Súbela desde Instagram.')
  },
  desconectar() { confirmar('¿Salir de esta cuenta?', 'Tus datos quedan guardados. Para volver, o para que entre otra persona, se escribe la clave.', 'Salir', () => { nube.token = ''; nube.visto = null; persistir(); pintar() }) },
  cerrar() { $('#dlg').close() },
  confirmar() { $('#dlg').close(); alConfirmar?.(); alConfirmar = null },
}
// Cambiar el peso de una serie lo cambia en las siguientes que tenían el mismo
function arrastrar(e, antes, w) { e.sets.slice(ui.serie + 1).forEach(x => { if (!x.done && x.w === antes) x.w = w }) }

let tMantener, repitio = false
document.addEventListener('click', ev => {
  audio()
  const b = ev.target.closest('[data-a]')
  if (repitio && b?.dataset.a === 'mas') { repitio = false; return }
  // Tocar fuera de la ventana la cierra, salvo que haya un formulario a medias
  if (ev.target === $('#dlg') && !$('#dlg form')) return $('#dlg').close()
  if (b) A[b.dataset.a](b.dataset.v, b.dataset.k)
})
let tRefresco
function refrescar() {
  const e = S.active?.exs[ui.ej]
  if (!e || !$('.abierto')) return
  const s = e.sets[ui.serie]
  if ($('#discos')) $('#discos').innerHTML = barraPeso(s.w)
  e.sets.forEach((x, k) => { if (!x.done) document.querySelector(`.series [data-v="${k}"]`).textContent = serieTxt(e, x) })
  if ($('[data-a=aguantar]')) $('[data-a=aguantar]').textContent = `Cronometrar ${dur(s.r)}`
}
// Mantener apretado − o + repite el cambio
document.addEventListener('pointerdown', ev => {
  repitio = false; clearInterval(tMantener)
  const b = ev.target.closest('[data-a=mas]')
  if (!b) return
  const { v, k } = b.dataset
  tMantener = setTimeout(() => { repitio = true; tMantener = setInterval(() => S.active ? A.mas(v, k) : clearInterval(tMantener), 110) }, 450)
})
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => clearInterval(tMantener))
// Deslizar hacia los lados cambia de ejercicio
let toque = null
document.addEventListener('touchstart', ev => {
  toque = ev.touches.length === 1 && ev.target.closest('.abierto') && !ev.target.closest('input, .mm') ? [ev.touches[0].clientX, ev.touches[0].clientY] : null
}, { passive: true })
document.addEventListener('touchend', ev => {
  if (!toque || !S.active || ui.ej == null) return
  const dx = ev.changedTouches[0].clientX - toque[0], dy = ev.changedTouches[0].clientY - toque[1], i = ui.ej + (dx < 0 ? 1 : -1)
  toque = null
  if (Math.abs(dx) > 70 && Math.abs(dy) < 45 && S.active.exs[i]) A.abrir(i)
}, { passive: true })
// Sin repintar todo aquí: el "change" ocurre justo antes del toque en otro botón
document.addEventListener('change', ev => {
  const i = ev.target, c = i.dataset.c
  if (i.id === 'archivo') return restaurar(i)
  if (!c) return
  if (c === 'w' || c === 'r') {
    const e = S.active.exs[ui.ej], s = e.sets[ui.serie], n = L.leerNum(i.value), antes = s[c]
    if (n == null || (c === 'r' && n < 1)) { i.value = antes == null ? '' : L.num(c === 'r' && cardio(e) ? Math.round(antes / 6) / 10 : antes); return }
    s[c] = c === 'r' ? Math.round(cardio(e) ? n * 60 : n) : n
    if (c === 'w') arrastrar(e, antes, n)
    // Esperar: si algo cambia de alto ahora, el botón se corre y se pierde el toque
    clearTimeout(tRefresco); tRefresco = setTimeout(refrescar, 350)
  } else if (c === 'graf') { ui.graf = i.value; pintar() }
  else if (c === 'comida') {
    const k = L.ymd(), l = new Set(S.meals[k] || [])
    i.checked ? l.add(i.value) : l.delete(i.value); S.meals[k] = [...l]; (S.mealsT ||= {})[k] = Date.now(); pintar(); $(`[data-c=comida][value=${i.value}]`)?.focus()
  } else if (c === 'nombredia') { if (i.value.trim()) { diaDe(ui.editDia).name = i.value.trim(); cambioCfg() } else i.value = diaDe(ui.editDia).name }
  else if (c === 'altura') { const n = L.leerNum(i.value), cm = n && n < 3 ? Math.round(n * 100) : n; if (cm >= 120 && cm <= 220) { S.altura = cm; cambioCfg(); avisar('Estatura guardada.') } else avisar('Escribe tu estatura en centímetros, por ejemplo 170.'); i.value = altura() ? L.num(altura()) : '' }
  else if (c === 'barra') { const n = L.leerNum(i.value); if (n) { S.barKg = n; cambioCfg() } i.value = L.num(S.barKg) }
  else if (c === 'sonido') S.sound = i.checked
  guardar()
})
// Al cerrar se vacía, para que el video deje de sonar
$('#dlg').addEventListener('close', () => { if (!$('#dlg').open) $('#dlg').innerHTML = '' })
document.addEventListener('input', ev => {
  const f = ev.target.closest('[data-f=sueno]')
  if (f) { const m = L.minutosSueno(f.de.value, f.a.value); $('#total').textContent = m ? L.horas(m) : '–' }
})
document.addEventListener('focusin', ev => { if (ev.target.matches('.ajuste input')) ev.target.select() })
document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches('.ajuste input')) ev.target.blur() })

document.addEventListener('submit', async ev => {
  ev.preventDefault()
  const f = ev.target, d = Object.fromEntries(new FormData(f))
  if (f.dataset.f === 'peso') {
    const kg = L.leerNum(d.kg)
    if (!kg || kg < 30 || kg > 250) return avisar('Escribe un peso entre 30 y 250 kg.')
    S.body = [...S.body.filter(b => b.d !== L.ymd()), { d: L.ymd(), kg, t: Date.now() }].sort((a, b) => a.d < b.d ? -1 : 1)
    guardar(); pintar(); return avisar('Peso guardado.')
  }
  if (f.dataset.f === 'cintura') {
    const cm = L.leerNum(d.cm)
    if (!cm || cm < 40 || cm > 200) return avisar('Escribe una medida entre 40 y 200 cm.')
    if (!d.d || d.d > L.ymd()) return avisar('Elige una fecha que ya pasó.')
    S.cintura = [...S.cintura.filter(c => c.d !== d.d), { d: d.d, cm, t: Date.now() }].sort((a, b) => a.d < b.d ? -1 : 1)
    guardar(); $('#dlg').close(); pintar(); return avisar('Cintura guardada.')
  }
  if (f.dataset.f === 'sueno') {
    const min = L.minutosSueno(d.de, d.a)
    if (!d.d || d.d > L.ymd()) return avisar('Elige una fecha que ya pasó.')
    if (!(min >= 60 && min <= 960)) return avisar('Revisa las horas: debe ser entre 1 y 16 horas.')
    S.sueno = [...S.sueno.filter(n => n.d !== d.d), { d: d.d, de: d.de, a: d.a, min, ...(d.cal && { cal: +d.cal }), t: Date.now() }].sort((a, b) => a.d < b.d ? -1 : 1)
    guardar(); $('#dlg').close(); pintar(); return avisar(`Guardado: ${L.horas(min)} de sueño.`)
  }
  if (f.dataset.f === 'clave') {
    let r
    try { r = await pedir('entrar', { clave: d.clave }) }
    catch (e) { return avisar(e.code === 401 ? 'Clave incorrecta.' : 'No se pudo conectar. Revisa tu internet.') }
    document.activeElement?.blur()
    const n = S.sessions.length
    if (!S.usuario && (n || S.active || S.sueno.length || S.cintura.length)) return confirmar(`¿Lo anotado aquí es de ${esc(Nombre(r.usuario))}?`, 'Este celular tiene datos sin dueño. Se sumarán a esa cuenta.', `Sí, es de ${esc(Nombre(r.usuario))}`, () => entrar(r))
    return entrar(r)
  }
  const n = k => L.leerNum(d[k]), i = +f.dataset.v, name = d.name.trim()
  const e = { name, sets: Math.round(n('sets')), min: Math.round(n('min')), max: Math.round(n('max')), rest: Math.round(n('rest')), step: n('step'), kind: d.kind, unit: d.unit }
  if (!name || !(e.sets >= 1 && e.sets <= 12) || !(e.min >= 1) || !(e.max >= 1) || !(e.rest >= 5) || !(e.step > 0)) return avisar('Revisa los números: 1 a 12 series, y nada en cero.')
  if (e.max < e.min) return avisar('El máximo no puede ser menor que el mínimo.')
  if (e.unit === 'seg') e.kind = 'corporal'
  let dia = diaDe(ui.editDia)
  if (!dia) { dia = { dow: ui.editDia, name: DIAS[ui.editDia], exs: [] }; S.routine.push(dia); S.routine.sort((a, b) => (a.dow || 7) - (b.dow || 7)) }
  const todos = S.routine.flatMap(x => x.exs)
  if (i >= 0) { const id = dia.exs[i].id; dia.exs[i] = { ...e, id }; todos.forEach(x => { if (x.id === id) x.name = name }) }
  else dia.exs.push({ ...e, id: todos.find(x => x.name.toLowerCase() === name.toLowerCase())?.id || `ej-${Date.now()}` })
  cambioCfg(); guardar(); $('#dlg').close(); pintar(); avisar('Ejercicio guardado.')
})

async function restaurar(i) {
  const f = i.files[0]; i.value = ''
  if (!f) return
  let d
  try { d = JSON.parse(await f.text()) } catch { /* se avisa abajo */ }
  if (!L.respaldoValido(d)) return avisar('Ese archivo no es un respaldo de Mi rutina.')
  confirmar('¿Restaurar este respaldo?', `Tiene ${d.sessions.length} entrenamientos y ${d.body.length} pesajes. ${nube.token ? 'Se suma a lo que ya está en el servidor.' : 'Reemplaza todo lo que hay en este celular.'}`, 'Restaurar respaldo', () => {
    const t = Date.now()
    S = { ...inicial(), ...d, usuario: S.usuario, active: null, timer: null, cfgT: t }
    // Marcados como recientes: si se habían borrado, vuelven
    S.sessions.forEach(s => { s.m = t }); S.body.forEach(b => { b.t = t }); S.sueno.forEach(n => { n.t = t }); S.cintura.forEach(c => { c.t = t }); ui.ej = null; ui.editDia = null; guardar(); pantalla(); pintar(); avisar('Respaldo restaurado.')
  })
}

// Tocar o pasar por un gráfico muestra el punto más cercano
function apuntar(ev) {
  const g = ev.target.closest?.('.grafico')
  if (!g) return
  const svg = g.querySelector('svg').getBoundingClientRect(), k = svg.width / 340, x = (ev.clientX - svg.left) / k
  const p = JSON.parse(g.dataset.pts).reduce((a, b) => Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a)
  const c = g.querySelector('.cruz'), t = g.querySelector('.globo')
  c.setAttribute('x1', p[0]); c.setAttribute('x2', p[0]); t.hidden = false; t.textContent = p[1]
  const m = t.offsetWidth / 2 + 4
  t.style.left = `${Math.min(g.clientWidth - m, Math.max(m, p[0] * k + 8))}px`
}
document.addEventListener('pointermove', apuntar); document.addEventListener('pointerdown', apuntar)

// Al volver a la app: recupera la pantalla encendida, la hora y el día actual
let diaVisto = L.ymd()
document.addEventListener('visibilitychange', () => {
  if (!S) return
  // Al salir, sube de inmediato lo que falte
  if (document.hidden) { if (nube.token && foto() !== nube.visto) sincronizar(); return }
  pantalla(); tic(); sincronizar()
  if (diaVisto !== L.ymd()) { diaVisto = L.ymd(); ui.dow = new Date().getDay(); pintar() }
})

window.addEventListener('online', () => { fallos = 0; sincronizar() })
try {
  db = await abrir()
  const guardado = await leer(clave(await leer('usuario')))
  S = { ...inicial(), ...guardado }
  // Versión anterior sin fechas de cambio: una rutina ya editada gana a la de fábrica
  if (guardado && !guardado.cfgT && JSON.stringify(S.routine) !== JSON.stringify(L.rutinaInicial())) S.cfgT = 1
  nube.token = await leer('token') || ''
  if (nube.token && !S.usuario) S.usuario = 'martin' // conectado antes de que hubiera dos personas
  if (S.active) abrirEj(pendiente())
  persistir(); pintar(); pantalla(); sincronizar()
  setInterval(tic, 200)
  // Trae lo anotado en otros dispositivos mientras la app está a la vista
  setInterval(() => { if (!document.hidden && navigator.onLine && !sincronizando && !fallos) sincronizar() }, 20000)
  // Baja las fotos de la rutina con calma, para tenerlas en el gimnasio sin señal
  setTimeout(async () => {
    if (!navigator.serviceWorker?.controller) return
    for (const f of new Set(S.routine.flatMap(d => d.exs).flatMap(e => L.guia(e.name)?.fotos || []))) await fetch(f).catch(() => {})
  }, 4000)
} catch (e) {
  console.error(e)
  $('#app').innerHTML = '<h1>No se pudo abrir</h1><p style="margin-top:16px">El navegador no deja guardar datos. Sal del modo privado y vuelve a abrir la app.</p>'
}
// Versión nueva: se aplica sola al bajar, sin interrumpir lo que se esté escribiendo
const sw = navigator.serviceWorker
if (sw && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  let habia = !!sw.controller, lista = false
  const aplicar = () => { if (lista && !$('#dlg').open && !document.activeElement?.matches('input, select')) location.reload() }
  sw.addEventListener('controllerchange', () => { if (habia) { lista = true; aplicar() } habia = true })
  const reg = sw.register('/gym/sw.js?v=19', { scope: '/gym/' }).catch(() => null)
  document.addEventListener('visibilitychange', () => { if (lista) aplicar(); else if (!document.hidden) reg.then(r => r?.update()).catch(() => {}) })
}

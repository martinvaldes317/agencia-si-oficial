// Lógica pura de la app (sin DOM). Tests: client/tests/gym-logic.test.mjs
export const DISCOS = [25, 20, 15, 10, 5, 2.5, 1.25]

const ej = (id, name, sets, min, max, kind = 'maquina', extra = {}) =>
  ({ id, name, sets, min, max, kind, unit: 'reps', rest: 75, step: 2.5, ...extra })
const PRIMERO = { rest: 150 }

export function rutinaInicial() {
  return [
    { dow: 1, name: 'Torso', exs: [
      ej('press-banca', 'Press banca', 4, 6, 8, 'barra', PRIMERO),
      ej('remo-barra', 'Remo con barra', 4, 6, 8, 'barra'),
      ej('press-militar', 'Press militar', 3, 8, 10, 'barra'),
      ej('jalon', 'Jalón al pecho', 3, 10, 10),
      ej('curl-biceps', 'Curl bíceps', 2, 12, 12, 'mancuerna'),
      ej('triceps-polea', 'Tríceps en polea', 2, 12, 12)] },
    { dow: 2, name: 'Piernas', exs: [
      ej('sentadilla', 'Sentadilla', 4, 6, 8, 'barra', PRIMERO),
      ej('pm-rumano', 'Peso muerto rumano', 3, 8, 10, 'barra'),
      ej('prensa', 'Prensa', 3, 10, 12),
      ej('curl-femoral', 'Curl femoral', 3, 10, 12),
      ej('gemelos', 'Gemelos', 4, 12, 15),
      ej('plancha', 'Plancha', 3, 40, 40, 'corporal', { unit: 'seg' })] },
    { dow: 4, name: 'Empuje', exs: [
      ej('press-inclinado', 'Press inclinado con mancuernas', 4, 8, 10, 'mancuerna', PRIMERO),
      ej('press-militar', 'Press militar', 3, 8, 10, 'barra'),
      ej('fondos', 'Fondos asistidos', 3, 8, 12, 'asistido'),
      ej('laterales', 'Elevaciones laterales', 4, 12, 15, 'mancuerna', { step: 1 }),
      ej('aperturas', 'Aperturas en máquina', 2, 12, 15),
      ej('ext-triceps', 'Extensión de tríceps', 3, 12, 12)] },
    { dow: 5, name: 'Tirón', exs: [
      ej('jalon', 'Jalón al pecho', 4, 8, 10, 'maquina', PRIMERO),
      ej('remo-polea', 'Remo en polea', 3, 8, 10),
      ej('remo-mancuerna', 'Remo con mancuerna', 3, 10, 10, 'mancuerna'),
      ej('face-pull', 'Face pull', 3, 15, 15),
      ej('curl-barra', 'Curl con barra', 3, 10, 10),
      ej('curl-martillo', 'Curl martillo', 2, 12, 12, 'mancuerna')] },
    { dow: 6, name: 'Piernas y glúteos', exs: [
      ej('pm-rumano', 'Peso muerto rumano', 4, 8, 10, 'barra', PRIMERO),
      ej('prensa', 'Prensa', 4, 10, 12),
      ej('zancadas', 'Zancadas (por pierna)', 3, 10, 10, 'mancuerna'),
      ej('hip-thrust', 'Hip thrust', 3, 8, 12, 'barra'),
      ej('ext-cuadriceps', 'Extensión de cuádriceps', 3, 12, 15),
      ej('abs-polea', 'Abdominales en polea', 3, 12, 12)] },
  ]
}

export const COMIDAS = [
  { id: 'desayuno', name: 'Desayuno', que: '80 g de avena, 300 ml de leche entera, 1 plátano, 20 g de maní', kcal: 700, prot: 27 },
  { id: 'media', name: 'Media mañana', que: '1 marraqueta con 2 huevos', kcal: 420, prot: 21 },
  { id: 'almuerzo', name: 'Almuerzo', que: '250 g de arroz cocido, 130 g de pollo, ensalada con 1 cucharada de aceite, 1 fruta', kcal: 750, prot: 45 },
  { id: 'entreno', name: 'Antes o después de entrenar', que: '1 yogur (200 g), 2 rebanadas de pan integral con mermelada', kcal: 370, prot: 15 },
  { id: 'cena', name: 'Cena', que: '300 g de papas, 100 g de carne magra, 1/4 de palta', kcal: 500, prot: 33 },
]
export const COMIDA_EXTRA = { id: 'extra', name: 'Extra para subir', que: '30 g de maní y 1 plátano', kcal: 270, prot: 9 }

// ── Fechas (siempre en hora local) ──
const p2 = n => String(n).padStart(2, '0')
export const ymd = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
export const fecha = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export function lunesDe(s) {
  const d = fecha(s)
  d.setDate(d.getDate() - (d.getDay() + 6) % 7)
  return ymd(d)
}
export const semanasEntre = (a, b) => Math.round((fecha(b) - fecha(a)) / 6048e5)

export function reloj(seg) {
  const s = Math.max(0, Math.round(seg)), h = Math.floor(s / 3600)
  const m = Math.floor(s % 3600 / 60)
  return h ? `${h}:${p2(m)}:${p2(s % 60)}` : `${m}:${p2(s % 60)}`
}
export const num = (n, dec = 2) => n == null ? '' : n.toLocaleString('es-CL', { maximumFractionDigits: dec })
export function leerNum(t) {
  const n = parseFloat(String(t).replace(',', '.'))
  return Number.isFinite(n) && n >= 0 ? n : null
}

// ── Discos por lado. null si el peso no alcanza ni la barra sola ──
export function discosPorLado(total, barra = 20) {
  if (total == null || total < barra) return null
  let falta = (total - barra) / 2
  const discos = []
  for (const d of DISCOS) while (falta >= d - 1e-9) { discos.push(d); falta -= d }
  return { discos, falta: Math.round(falta * 100) / 100 }
}

// ── Historial ──
export const hechas = ex => ex.sets.filter(s => s.done)
const conEj = (s, id) => s.exs.find(e => e.id === id && hechas(e).length)

// Prefiere el mismo día de la rutina (mismo rango de repeticiones)
export function ultimaVez(sessions, id, dow) {
  const con = sessions.filter(s => conEj(s, id)).sort((a, b) => b.start - a.start)
  const s = con.find(x => x.dow === dow) || con[0]
  return s ? { date: s.date, ex: conEj(s, id) } : null
}

// Rutina de lunes a viernes: fuerza de cuerpo completo, abdomen a diario y cardio al final
export function rutinaMixta() {
  const F = { rest: 75 }, A = { rest: 45 }, seg = { unit: 'seg', rest: 45 }
  const cardio = (id, name, min, max) => ej(id, name, 1, min * 60, max * 60, 'corporal', { unit: 'seg', rest: 60 })
  return [
    { dow: 1, name: 'Piernas y abdomen', exs: [
      ej('goblet', 'Sentadilla goblet', 3, 10, 12, 'mancuerna', F),
      ej('prensa', 'Prensa', 3, 12, 15, 'maquina', F),
      ej('curl-femoral', 'Curl femoral', 3, 12, 15, 'maquina', F),
      ej('plancha', 'Plancha', 3, 20, 45, 'corporal', seg),
      ej('crunch-inverso', 'Crunch inverso', 3, 10, 15, 'corporal', A),
      cardio('caminata', 'Caminata inclinada', 20, 30)] },
    { dow: 2, name: 'Torso y abdomen', exs: [
      ej('jalon', 'Jalón al pecho', 3, 10, 12, 'maquina', F),
      ej('press-inclinado', 'Press inclinado con mancuernas', 3, 10, 12, 'mancuerna', { ...F, step: 1 }),
      ej('remo-polea', 'Remo en polea', 3, 10, 12, 'maquina', F),
      ej('laterales', 'Elevaciones laterales', 2, 12, 15, 'mancuerna', { rest: 60, step: 1 }),
      ej('dead-bug', 'Dead bug (por lado)', 3, 8, 12, 'corporal', A),
      cardio('bicicleta', 'Bicicleta estática', 20, 30)] },
    { dow: 3, name: 'Cardio y abdomen', exs: [
      ej('plancha', 'Plancha', 3, 20, 45, 'corporal', seg),
      ej('crunch-bicicleta', 'Crunch bicicleta (por lado)', 3, 10, 15, 'corporal', A),
      ej('plancha-lateral', 'Plancha lateral', 4, 15, 30, 'corporal', seg),
      cardio('caminata', 'Caminata inclinada', 30, 40)] },
    { dow: 4, name: 'Glúteos y abdomen', exs: [
      ej('hip-thrust', 'Hip thrust', 3, 10, 12, 'barra', F),
      ej('zancadas', 'Zancadas (por pierna)', 3, 8, 12, 'mancuerna', { ...F, step: 1 }),
      ej('ext-cuadriceps', 'Extensión de cuádriceps', 3, 12, 15, 'maquina', F),
      ej('abs-polea', 'Abdominales en polea', 3, 12, 15, 'maquina', { rest: 60 }),
      ej('plancha-lateral', 'Plancha lateral', 4, 15, 30, 'corporal', seg),
      cardio('eliptica', 'Elíptica', 20, 30)] },
    { dow: 5, name: 'Cuerpo completo', exs: [
      ej('goblet', 'Sentadilla goblet', 3, 10, 12, 'mancuerna', F),
      ej('remo-mancuerna', 'Remo con mancuerna', 3, 10, 12, 'mancuerna', F),
      ej('aperturas', 'Aperturas en máquina', 2, 12, 15, 'maquina', F),
      ej('dead-bug', 'Dead bug (por lado)', 3, 8, 12, 'corporal', A),
      ej('crunch-inverso', 'Crunch inverso', 3, 10, 15, 'corporal', A),
      cardio('bicicleta', 'Bicicleta estática', 20, 30)] },
  ]
}

export function planificar(def, last) {
  const n = def.sets
  const vacio = (w, r) => Array.from({ length: n }, () => ({ w, r, done: false }))
  if (!last) return { sube: false, sets: vacio(null, def.min) }
  const h = hechas(last.ex)
  const completo = h.length >= n && h.every(s => s.r >= def.max)
  if (def.kind === 'corporal') {
    const base = Math.min(...h.map(s => s.r))
    return completo
      ? { sube: true, sets: vacio(null, base + (def.unit !== 'seg' ? 1 : def.min >= 300 ? 60 : 5)) }
      : { sube: false, sets: vacio(null, Math.max(base, def.min)) }
  }
  if (completo) {
    const ws = h.map(s => s.w)
    if (def.kind === 'asistido') {
      const w = Math.max(...ws)
      if (w > 0) return { sube: true, sets: vacio(Math.max(0, w - def.step), def.min) }
    } else return { sube: true, sets: vacio(Math.min(...ws) + def.step, def.min) }
  }
  return { sube: false, sets: Array.from({ length: n }, (_, i) => {
    const s = h[Math.min(i, h.length - 1)]
    return { w: s.w, r: s.r, done: false }
  }) }
}

export const rm1 = (w, r) => r === 1 ? w : w * (1 + r / 30)

// Mejor marca del ejercicio en una sesión: peso, ayuda (menos es mejor), reps o segundos
export function marca(ex) {
  const h = hechas(ex)
  if (!h.length) return null
  if (ex.kind === 'corporal') return Math.max(...h.map(s => s.r))
  const ws = h.map(s => s.w)
  return ex.kind === 'asistido' ? Math.min(...ws) : Math.max(...ws)
}
export function serieDe(sessions, id) {
  return sessions.filter(s => conEj(s, id)).sort((a, b) => a.start - b.start).map(s => {
    const ex = conEj(s, id), h = hechas(ex)
    const rms = ['corporal', 'asistido'].includes(ex.kind) ? [] : h.filter(x => x.w > 0 && x.r > 0 && x.r <= 15).map(x => rm1(x.w, x.r))
    return { date: s.date, v: marca(ex), rm: rms.length ? Math.max(...rms) : null, sets: h, kind: ex.kind, unit: ex.unit }
  })
}
export function records(session, previas) {
  return session.exs.flatMap(ex => {
    const v = marca(ex), antes = serieDe(previas, ex.id).map(x => x.v)
    if (v == null || !antes.length) return []
    const mejor = ex.kind === 'asistido' ? Math.min(...antes) : Math.max(...antes)
    return (ex.kind === 'asistido' ? v < mejor : v > mejor) ? [{ ex, v, antes: mejor }] : []
  })
}
// kg movidos; con mancuernas el peso anotado es por mancuerna
export function volumen(session) {
  return session.exs.reduce((t, ex) => ['corporal', 'asistido'].includes(ex.kind) ? t :
    t + hechas(ex).reduce((a, s) => a + s.w * s.r * (ex.kind === 'mancuerna' ? 2 : 1), 0), 0)
}

// ── Peso corporal ──
export function promedios(body) {
  const m = new Map()
  for (const b of body) { const k = lunesDe(b.d); m.set(k, [...(m.get(k) || []), b.kg]) }
  return [...m].sort((a, b) => a[0] < b[0] ? -1 : 1)
    .map(([semana, v]) => ({ semana, n: v.length, kg: v.reduce((a, b) => a + b, 0) / v.length }))
}
// Compara la última semana con la más reciente que esté al menos 2 semanas atrás
export function ritmo(body, bajar = false) {
  const p = promedios(body), fin = p.at(-1)
  const ini = p.filter(x => semanasEntre(x.semana, fin.semana) >= 2).at(-1)
  if (!ini) return null
  const kg = Math.round((fin.kg - ini.kg) / semanasEntre(ini.semana, fin.semana) * 100) / 100
  if (bajar) return { kg, estado: kg > -0.1 ? 'nada' : kg > -0.25 ? 'lento' : kg >= -0.75 ? 'meta' : 'rapido' }
  return { kg, estado: kg <= 0 ? 'nada' : kg < 0.15 ? 'lento' : kg <= 0.3 ? 'meta' : 'rapido' }
}

// ── Sueño: una noche por fecha de despertar, { d, de: '23:30', a: '07:15', min, cal? } ──
export function minutosSueno(de, a) {
  const m = h => { const x = /^(\d\d):(\d\d)/.exec(h || ''); return x ? x[1] * 60 + +x[2] : NaN }
  return (m(a) - m(de) + 1440) % 1440 // cruza la medianoche
}
export const horas = min => { const h = Math.floor(Math.round(min) / 60), m = Math.round(min) % 60; return `${h} h${m ? ` ${m} min` : ''}` }
// Promedio de las noches anotadas entre las últimas n fechas
export function promedioSueno(sueno, hoy, n = 7) {
  const x = fecha(hoy); x.setDate(x.getDate() - n + 1)
  const l = sueno.filter(s => s.d >= ymd(x) && s.d <= hoy)
  return l.length ? { n: l.length, min: l.reduce((t, s) => t + s.min, 0) / l.length } : null
}

// IMC: solo peso y estatura, no distingue grasa de músculo
export function imc(kg, cm) {
  const v = Math.round(kg / (cm / 100) ** 2 * 10) / 10
  return { v, rango: v < 18.5 ? 'bajo el rango normal' : v < 25 ? 'en el rango normal' : v < 30 ? 'sobre el rango normal' : 'muy sobre el rango normal' }
}

// Peso objetivo con fecha: { kg, desde, fecha }. Sirve para bajar o para subir
export function avanceMeta(o, kg, hoy) {
  const total = o.desde - o.kg, hecho = o.desde - kg
  const faltan = Math.round((total > 0 ? kg - o.kg : o.kg - kg) * 10) / 10
  return { faltan: Math.max(0, faltan), lista: faltan <= 0, parte: Math.min(1, Math.max(0, hecho / total)), dias: Math.round((fecha(o.fecha) - fecha(hoy)) / 864e5) }
}

export function respaldoValido(d) {
  return !!d && d.v === 1 && Array.isArray(d.routine) && Array.isArray(d.sessions) && Array.isArray(d.body) &&
    d.routine.every(x => Number.isInteger(x.dow) && Array.isArray(x.exs)) &&
    d.sessions.every(s => typeof s.date === 'string' && Array.isArray(s.exs) && s.exs.every(e => Array.isArray(e.sets))) &&
    d.body.every(b => typeof b.d === 'string' && Number.isFinite(b.kg)) &&
    (d.sueno === undefined || Array.isArray(d.sueno) && d.sueno.every(n => typeof n.d === 'string' && Number.isFinite(n.min))) &&
    (d.cintura === undefined || Array.isArray(d.cintura) && d.cintura.every(c => typeof c.d === 'string' && Number.isFinite(c.cm)))
}

// ── Sincronización ──
// Lo que viaja al servidor. El entrenamiento en curso y el temporizador son de cada celular.
export const compartido = S => ({
  v: 1, routine: S.routine, extra: S.extra, barKg: S.barKg, cfgT: S.cfgT || 0,
  sessions: S.sessions, body: S.body, meals: S.meals, mealsT: S.mealsT || {},
  borrados: S.borrados || {}, created: S.created, sueno: S.sueno || [],
  cintura: S.cintura || [], altura: S.altura || null,
})
// Une dos estados sin perder nada: fusionar(a, b) equivale a fusionar(b, a)
export function fusionar(a, b) {
  a = compartido(a); b = compartido(b)
  const borrados = { ...a.borrados }
  for (const [k, t] of Object.entries(b.borrados)) borrados[k] = Math.max(t, borrados[k] || 0)
  const txt = x => JSON.stringify(x)
  const gana = (x, y, tx, ty) => tx !== ty ? (tx > ty ? x : y) : (txt(x) >= txt(y) ? x : y)
  const unir = (l1, l2, id, t, pre) => {
    const m = new Map()
    for (const x of [...l1, ...l2]) m.set(id(x), m.has(id(x)) ? gana(m.get(id(x)), x, t(m.get(id(x))), t(x)) : x)
    return [...m.values()].filter(x => !(borrados[pre + id(x)] >= t(x)))
  }
  const tb = x => x.t || 0, ts = x => x.m || x.end || 0
  // El peso de ejemplo de un celular nuevo no debe entrar si el otro lado ya tiene pesajes
  const real = l => l.filter(x => !x.ejemplo), hay = real(a.body).length + real(b.body).length > 0
  const cfg = gana(a, b, a.cfgT, b.cfgT)
  const meals = {}, mealsT = {}
  for (const d of [...new Set([...Object.keys(a.meals), ...Object.keys(b.meals)])].sort()) {
    const ta = a.meals[d] ? a.mealsT[d] || 1 : 0, tz = b.meals[d] ? b.mealsT[d] || 1 : 0
    meals[d] = gana(a.meals[d] || [], b.meals[d] || [], ta, tz); mealsT[d] = Math.max(ta, tz)
  }
  return {
    v: 1, routine: cfg.routine, extra: cfg.extra, barKg: cfg.barKg, cfgT: cfg.cfgT,
    sessions: unir(a.sessions, b.sessions, s => s.id, ts, 's:').sort((x, y) => x.start - y.start || (x.id < y.id ? -1 : 1)),
    body: unir(hay ? real(a.body) : a.body, hay ? real(b.body) : b.body, x => x.d, tb, 'b:').sort((x, y) => x.d < y.d ? -1 : 1),
    meals, mealsT, borrados: Object.fromEntries(Object.entries(borrados).sort((x, y) => x[0] < y[0] ? -1 : 1)),
    created: Math.min(a.created, b.created),
    sueno: unir(a.sueno, b.sueno, x => x.d, tb, 'n:').sort((x, y) => x.d < y.d ? -1 : 1),
    cintura: unir(a.cintura, b.cintura, x => x.d, tb, 'c:').sort((x, y) => x.d < y.d ? -1 : 1),
    altura: cfg.altura || a.altura || b.altura,
  }
}

// ── Racha y premios (se calculan del historial: no hay nada extra que sincronizar) ──
// Suma entrenamientos mientras cada semana cerrada tenga todos los del plan menos uno.
// No es diaria a propósito: los descansos son parte del plan. La primera semana siempre vale.
export function racha(sessions, hoy, plan = 5) {
  const sem = new Map()
  for (const s of sessions) {
    const k = lunesDe(s.date), w = sem.get(k) || { dias: new Set(), plan: 0 }
    w.dias.add(s.date); w.plan = Math.max(w.plan, s.plan || 0); sem.set(k, w)
  }
  const minimo = w => Math.max(1, (w?.plan || plan) - 1), actual = lunesDe(hoy), r = { dias: 0, mejor: 0, faltan: 0, completas: 0 }
  if (!sem.size) return r
  const primera = [...sem.keys()].sort()[0]
  for (let k = primera, n = 0; k <= actual && n < 5000; n++) {
    const w = sem.get(k), t = w?.dias.size || 0
    if (w && t >= (w.plan || plan)) r.completas++
    r.mejor = Math.max(r.mejor, r.dias + t) // lo ya alcanzado no se pierde si la semana cierra mal
    r.dias = k === primera || k === actual || t >= minimo(w) ? r.dias + t : 0
    if (k === actual) r.faltan = k === primera ? 0 : Math.max(0, minimo(w) - t)
    const d = fecha(k); d.setDate(d.getDate() + 7); k = ymd(d)
  }
  return r
}
export const PREMIOS = [
  ['entrenos', 1, 'Primer entrenamiento', 'verde'], ['entrenos', 10, '10 entrenamientos', 'verde'], ['entrenos', 50, '50 entrenamientos', 'verde'], ['entrenos', 100, '100 entrenamientos', 'verde'],
  ['racha', 5, 'Racha de 5', 'rojo'], ['racha', 15, 'Racha de 15', 'rojo'], ['racha', 30, 'Racha de 30', 'rojo'], ['racha', 60, 'Racha de 60', 'rojo'],
  ['semanas', 1, 'Semana completa', 'azul'], ['semanas', 4, '4 semanas completas', 'azul'], ['semanas', 12, '12 semanas completas', 'azul'],
  ['records', 1, 'Primer récord', 'amarillo'], ['records', 10, '10 récords', 'amarillo'], ['records', 50, '50 récords', 'amarillo'],
  ['kilos', 10000, '10 toneladas movidas', 'blanco'], ['kilos', 50000, '50 toneladas movidas', 'blanco'], ['kilos', 200000, '200 toneladas movidas', 'blanco'],
].map(([tipo, meta, name, color]) => ({ id: `${tipo}-${meta}`, tipo, meta, name, color, cifra: tipo === 'kilos' ? `${meta / 1000} t` : String(meta) }))

export function premios(sessions, hoy, plan) {
  const r = racha(sessions, hoy, plan), mejor = new Map(), v = { entrenos: sessions.length, racha: r.mejor, semanas: r.completas, records: 0, kilos: 0 }
  for (const s of [...sessions].sort((a, b) => a.start - b.start)) {
    v.kilos += volumen(s)
    for (const ex of s.exs) {
      const m = marca(ex)
      if (m == null) continue
      const x = ex.kind === 'asistido' ? -m : m, antes = mejor.get(ex.id)
      if (antes != null && x > antes) v.records++
      if (antes == null || x > antes) mejor.set(ex.id, x)
    }
  }
  return PREMIOS.map(p => ({ ...p, valor: Math.min(v[p.tipo], p.meta), listo: v[p.tipo] >= p.meta }))
}

// ── Guía de cada ejercicio: fotos en fotos/<id>-0.jpg y -1.jpg (free-exercise-db, dominio público) ──
// Se busca por nombre y no por id: si alguien renombra un ejercicio, no debe quedar la foto de otro.
const GUIAS = {
  'goblet': 'Sostén la mancuerna pegada al pecho. Baja como si te sentaras, con el torso derecho y los talones apoyados, y sube apretando los glúteos.',
  'dead-bug': 'Boca arriba, brazos al techo y rodillas a 90 grados. Baja a la vez un brazo y la pierna contraria, botando el aire. La espalda baja no se despega del suelo.',
  'plancha-lateral': 'Codo bajo el hombro y cuerpo en línea. Sube la cadera y mantén. Haz una serie por lado, alternando. Si cuesta mucho, apoya las rodillas.',
  'crunch-inverso': 'Boca arriba con las rodillas flexionadas. Lleva las rodillas al pecho despegando apenas la cadera con el abdomen, y baja lento, sin impulso.',
  'crunch-bicicleta': 'Lleva el codo hacia la rodilla contraria mientras estiras la otra pierna. Hazlo lento y no tires del cuello con las manos.',
  'caminata': 'Camina rápido con 3 a 8 % de inclinación, sin colgarte de las barras. Debes poder hablar en frases cortas. Los últimos 2 minutos, baja el ritmo.',
  'bicicleta': 'Ajusta el sillín para que la rodilla quede casi estirada abajo. Pedalea a un ritmo en que puedas hablar en frases cortas. Los últimos 2 minutos, baja el ritmo.',
  'eliptica': 'Espalda derecha y pies apoyados completos. Empuja y tira también con los brazos, a un ritmo en que puedas hablar en frases cortas. Los últimos 2 minutos, baja el ritmo.',
  'press-banca': 'Hombros atrás y abajo, pies firmes. Baja la barra controlada hasta la mitad del pecho y empuja. Pide ayuda o usa topes si vas pesado.',
  'remo-barra': 'Inclina el torso con la espalda recta. Lleva la barra hacia el ombligo juntando los omóplatos, sin balancearte.',
  'press-militar': 'Aprieta abdomen y glúteos. Empuja la barra desde los hombros hasta estirar los brazos, sin arquear la espalda baja.',
  'jalon': 'Pecho arriba. Baja la barra hacia la parte alta del pecho llevando los codos hacia abajo, y sube lento.',
  'curl-biceps': 'Codos pegados al cuerpo. Sube girando las palmas hacia ti y baja lento, sin impulso de la espalda.',
  'triceps-polea': 'Codos fijos a los costados. Empuja hasta estirar los brazos y vuelve lento; solo se mueven los antebrazos.',
  'sentadilla': 'Pies al ancho de hombros. Baja como si te sentaras, con la espalda firme, las rodillas en la línea de los pies y los talones apoyados.',
  'pm-rumano': 'Parte de pie, con rodillas apenas flexionadas. Lleva la cadera atrás y baja la barra pegada a las piernas hasta sentir el estiramiento atrás del muslo. Espalda siempre recta.',
  'prensa': 'Espalda baja y glúteos pegados al respaldo. Baja hasta donde no se despeguen y empuja sin trabar las rodillas.',
  'curl-femoral': 'Cadera pegada al banco. Lleva los talones hacia los glúteos y baja lento.',
  'gemelos': 'Baja los talones hasta sentir el estiramiento, sube a la punta de los pies y pausa un segundo arriba.',
  'plancha': 'Codos bajo los hombros y cuerpo en línea recta. Aprieta abdomen y glúteos, y no dejes caer la cadera.',
  'press-inclinado': 'Banco a unos 30 grados. Baja las mancuernas a los lados del pecho y empuja hacia arriba, con los hombros atrás.',
  'fondos': 'Hombros lejos de las orejas. Baja hasta que los codos lleguen a unos 90 grados y sube. En la máquina, la plataforma te ayuda: más peso es más ayuda.',
  'laterales': 'Codos apenas flexionados. Sube los brazos a los lados hasta la altura de los hombros y baja lento, sin impulso.',
  'aperturas': 'Espalda apoyada y codos apenas flexionados. Junta los brazos al frente apretando el pecho y abre con control.',
  'ext-triceps': 'Apoya bien los brazos y deja quietos los codos. Estira por completo y vuelve lento.',
  'remo-polea': 'Espalda recta. Lleva el agarre al abdomen juntando los omóplatos, sin echar el cuerpo hacia atrás.',
  'remo-mancuerna': 'Apoya una mano y una rodilla en el banco, con la espalda plana. Lleva la mancuerna hacia la cadera sin girar el torso.',
  'face-pull': 'Polea a la altura de la cara. Tira la cuerda hacia la frente abriendo los codos y las manos.',
  'curl-barra': 'Codos pegados al cuerpo. Sube la barra sin balancear la espalda y baja lento.',
  'curl-martillo': 'Palmas mirándose durante todo el movimiento. Codos quietos, y baja lento.',
  'zancadas': 'Da un paso largo y baja hasta que la rodilla de atrás casi toque el suelo. Torso derecho y empuja con el talón de adelante.',
  'hip-thrust': 'Apoya los omóplatos en el banco. Sube la cadera hasta quedar en línea con las rodillas, aprieta los glúteos y no arquees la espalda baja.',
  'ext-cuadriceps': 'Espalda apoyada y rodillas alineadas con el eje de la máquina. Estira las piernas, pausa y baja lento.',
  'abs-polea': 'De rodillas, con la cuerda junto a la cabeza. Acerca las costillas a la cadera usando el abdomen, sin tirar con los brazos.',
}
// Videos de YouTube (reproductor oficial). Si uno desaparece, basta cambiar su código aquí.
const VIDEOS = {
  'goblet': '5HHITKuLxUs',
  'dead-bug': 'jdiE9CQDebo',
  'plancha-lateral': '_pC85gFwcmU',
  'crunch-inverso': 'mzeKszLNGEQ',
  'crunch-bicicleta': '1we3bh9uhqY',
  'caminata': '9ccVxEvWtpA',
  'bicicleta': 'zaUWNvgelAU',
  'eliptica': '8UjgH8RH608',
  'press-banca': 'TAH8RxOS0VI',
  'remo-barra': '3uiWjik2yEQ',
  'press-militar': 'xM2FGQuhZAY',
  'jalon': 'x2Y6Mb41zjY',
  'curl-biceps': 'ajJWRrU5Fxo',
  'triceps-polea': 'cGEPFQ99pyQ',
  'sentadilla': 'dsCuiccYNGs',
  'pm-rumano': 'BJgFG614Ljs',
  'prensa': 'hl-EJUQ2yuc',
  'curl-femoral': '9xbBr5Ytl8c',
  'gemelos': 'oVDpGxF8-Qo',
  'plancha': 'd0atctiI7Vw',
  'press-inclinado': 'MkMf308jXww',
  'fondos': 'lh5-K9Ll71s',
  'laterales': 'hgLpdwMtEEs',
  'aperturas': 'WKfTStqIXrw',
  'ext-triceps': 'RDGZcBxTE74',
  'remo-polea': 'R2ZjMO4YEMA',
  'remo-mancuerna': '6sP06AxKAzU',
  'face-pull': 'X-xCQ1gh-kA',
  'curl-barra': 'PY9QylAMtyE',
  'curl-martillo': 'OPqe0kCxmR8',
  'zancadas': 'bG5T65o7wW8',
  'hip-thrust': '14wE63cK26I',
  'ext-cuadriceps': 'DI34ngDC8FU',
  'abs-polea': 'ui3iEsYbXtI',
}
const plano = t => t.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const POR_NOMBRE = new Map([...rutinaInicial(), ...rutinaMixta()].flatMap(d => d.exs).map(e => [plano(e.name), e.id]))
export function guia(name) {
  const id = POR_NOMBRE.get(plano(name))
  return id ? { id, texto: GUIAS[id], video: VIDEOS[id], fotos: (id === 'plancha' ? [0] : [0, 1]).map(n => `/gym/fotos/${id}-${n}.jpg`) } : null
}

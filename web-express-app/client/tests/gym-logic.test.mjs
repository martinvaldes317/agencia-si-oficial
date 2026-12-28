import test from 'node:test'
import assert from 'node:assert/strict'
import * as L from '../public/gym/logic.js'

const def = { id: 'a', sets: 2, min: 6, max: 8, kind: 'barra', unit: 'reps', step: 2.5 }
const ses = (date, sets, o = {}) => ({ date, dow: o.dow ?? 1, start: +L.fecha(date),
  exs: [{ ...def, ...o, sets: sets.map(([w, r, done = true]) => ({ w, r, done })) }] })
const plan = (s, d = def) => L.planificar(d, L.ultimaVez(s, 'a', 1))

test('rutina: 5 días de 6 ejercicios, plan de comidas suma 2.740 kcal y 141 g', () => {
  const r = L.rutinaInicial()
  assert.deepEqual(r.map(d => d.exs.length), [6, 6, 6, 6, 6])
  assert.ok(r.every(d => d.exs[0].rest === 150 && d.exs.slice(1).every(e => e.rest === 75)))
  assert.equal(L.COMIDAS.reduce((a, c) => a + c.kcal, 0), 2740)
  assert.equal(L.COMIDAS.reduce((a, c) => a + c.prot, 0), 141)
})
test('discos por lado', () => {
  assert.deepEqual(L.discosPorLado(62.5), { discos: [20, 1.25], falta: 0 })
  assert.deepEqual(L.discosPorLado(20), { discos: [], falta: 0 })
  assert.equal(L.discosPorLado(15), null)
  assert.equal(L.discosPorLado(41).falta, 0.5)
})
test('sube de peso solo con todas las series al máximo', () => {
  assert.deepEqual(plan([ses('2026-12-21', [[40, 8], [40, 8]])]).sets[0], { w: 42.5, r: 6, done: false })
  assert.equal(plan([ses('2026-12-21', [[40, 8], [40, 7]])]).sube, false)
  assert.equal(plan([ses('2026-12-21', [[40, 8], [40, 8, false]])]).sube, false)
  assert.equal(plan([]).sets[0].w, null)
})
test('asistido baja la ayuda; plancha suma 5 s', () => {
  const a = { ...def, kind: 'asistido' }, p = { ...def, kind: 'corporal', unit: 'seg', min: 40, max: 40 }
  assert.equal(plan([ses('2026-12-21', [[20, 8], [20, 8]], a)], a).sets[0].w, 17.5)
  assert.equal(plan([ses('2026-12-21', [[0, 8], [0, 8]], a)], a).sets[0].w, 0)
  assert.equal(plan([ses('2026-12-21', [[null, 40], [null, 40]], p)], p).sets[0].r, 45)
})
test('última vez prefiere el mismo día de rutina', () => {
  const s = [ses('2026-12-21', [[40, 8]]), ses('2026-12-24', [[35, 10]], { dow: 4 })]
  assert.equal(L.ultimaVez(s, 'a', 1).date, '2026-12-21')
  assert.equal(L.ultimaVez(s, 'a', 6).date, '2026-12-24')
})
test('récords y volumen', () => {
  const n = ses('2026-12-28', [[45, 6]])
  assert.equal(L.records(n, []).length, 0)
  assert.equal(L.records(n, [ses('2026-12-21', [[40, 8]])])[0].antes, 40)
  assert.equal(L.volumen(n), 270)
  assert.equal(L.volumen(ses('2026-12-28', [[10, 10]], { kind: 'mancuerna' })), 200)
})
test('ritmo de peso, incluso cruzando el año', () => {
  const b = (...x) => x.map(([d, kg]) => ({ d, kg }))
  assert.equal(L.lunesDe('2027-01-03'), '2026-12-28')
  assert.equal(L.ritmo(b(['2026-12-28', 55], ['2027-01-05', 55.2])), null)
  assert.deepEqual(L.ritmo(b(['2026-12-28', 55], ['2027-01-12', 55.4])), { kg: 0.2, estado: 'meta' })
  assert.equal(L.ritmo(b(['2026-12-28', 55], ['2027-01-12', 55])).estado, 'nada')
})
test('números, reloj y respaldo', () => {
  assert.equal(L.leerNum('42,5'), 42.5); assert.equal(L.leerNum(''), null); assert.equal(L.leerNum('-3'), null)
  assert.equal(L.reloj(150), '2:30'); assert.equal(L.reloj(3725), '1:02:05')
  assert.equal(L.respaldoValido({ v: 1, routine: L.rutinaInicial(), sessions: [], body: [] }), true)
  assert.equal(L.respaldoValido({ v: 1, routine: [] }), false)
})

const est = o => ({ v: 1, routine: [], extra: false, barKg: 20, sessions: [], body: [], meals: {}, created: 1, ...o })
const igual = (a, b) => { const r = L.fusionar(a, b); assert.deepEqual(r, L.fusionar(b, a)); assert.deepEqual(r, L.fusionar(r, r)); return r }
test('fusionar: une entrenamientos y pesajes de dos celulares, respeta borrados', () => {
  const s = (id, end) => ({ id, start: end - 1, end, exs: [] })
  const r = igual(est({ sessions: [s('1', 10), s('2', 20)], body: [{ d: '2026-12-28', kg: 55, t: 5 }] }),
    est({ sessions: [s('1', 10), s('3', 30)], borrados: { 's:2': 25 }, body: [{ d: '2026-12-28', kg: 56, t: 9 }, { d: '2026-12-29', kg: 55.5, t: 9 }] }))
  assert.deepEqual(r.sessions.map(x => x.id), ['1', '3'])
  assert.deepEqual(r.body.map(x => x.kg), [56, 55.5])
  // restaurado después de borrar: vuelve
  assert.equal(igual(est({ sessions: [{ ...s('2', 20), m: 40 }] }), est({ borrados: { 's:2': 25 } })).sessions.length, 1)
})
test('fusionar: gana la configuración y las comidas más recientes; el peso de ejemplo no contamina', () => {
  const r = igual(est({ cfgT: 9, barKg: 15, meals: { d: ['a'] }, mealsT: { d: 3 }, body: [{ d: '2027-01-10', kg: 55, ejemplo: true }] }),
    est({ cfgT: 4, meals: { d: [], e: ['z'] }, mealsT: { d: 8 }, body: [{ d: '2027-01-01', kg: 57 }] }))
  assert.equal(r.barKg, 15); assert.deepEqual(r.meals, { d: [], e: ['z'] }); assert.deepEqual(r.body.map(x => x.kg), [57])
  assert.equal(igual(est({ body: [{ d: 'x', kg: 55, ejemplo: true }] }), est({})).body.length, 1)
})

const dias = (...ds) => ds.map((d, i) => ({ id: String(i), date: d, start: +L.fecha(d) + i, end: 1, exs: [], plan: 5 }))
test('racha: respeta descansos, permite una falta por semana y se corta con dos', () => {
  const s1 = ['2026-12-31', '2027-01-02'], s2 = ['2027-01-04', '2027-01-05', '2027-01-07', '2027-01-08']
  const r = (h, ...d) => L.racha(dias(...d), h, 5)
  assert.deepEqual(r('2027-01-02'), { dias: 0, mejor: 0, faltan: 0, completas: 0 })
  assert.equal(r('2027-01-02', ...s1).dias, 2) // primera semana a medias, cruzando el año
  assert.equal(r('2027-01-04', ...s1).faltan, 4)
  assert.equal(r('2027-01-13', ...s1, ...s2).dias, 6)
  const rota = r('2027-01-13', ...s1, ...s2.slice(0, 3))
  assert.equal(rota.dias, 0); assert.equal(rota.mejor, 5)
  assert.equal(r('2027-01-20', ...s1, ...s2).dias, 0) // una semana entera sin entrenar
  assert.equal(r('2027-01-10', ...s2, '2027-01-08', '2027-01-09').completas, 1) // dos el mismo día cuentan una vez
})
test('premios: récords, kilos y avance', () => {
  const s = [ses('2026-12-21', [[40, 8]]), ses('2026-12-28', [[42.5, 8]])].map((x, i) => ({ ...x, id: String(i) }))
  const p = Object.fromEntries(L.premios(s, '2026-12-28', 5).map(x => [x.id, x]))
  assert.ok(p['entrenos-1'].listo); assert.ok(p['records-1'].listo); assert.equal(p['records-10'].valor, 1)
  assert.equal(p['kilos-10000'].valor, 660); assert.equal(p['racha-5'].listo, false)
  assert.equal(L.premios([], '2026-12-28', 5).some(x => x.listo), false)
})
test('guía: los 26 ejercicios tienen texto y fotos; un nombre cambiado no hereda la foto', async () => {
  const { existsSync } = await import('node:fs')
  const nombres = new Set(L.rutinaInicial().flatMap(d => d.exs).map(e => e.name))
  assert.equal(nombres.size, 26)
  for (const n of nombres) { const g = L.guia(n); assert.ok(g?.texto, n); assert.match(g.video, /^[\w-]{11}$/); for (const f of g.fotos) assert.ok(existsSync(new URL(`../public${f}`, import.meta.url)), f) }
  assert.equal(L.guia(' JALON al pecho ').id, 'jalon'); assert.equal(L.guia('Sentadilla búlgara'), null)
})

test('sueño: cruza la medianoche, promedia la semana y se sincroniza', () => {
  assert.equal(L.minutosSueno('23:30', '07:15'), 465)
  assert.equal(L.minutosSueno('01:00', '08:00'), 420)
  assert.ok(Number.isNaN(L.minutosSueno('', '08:00')))
  assert.equal(L.horas(465), '7 h 45 min'); assert.equal(L.horas(420), '7 h'); assert.equal(L.horas(479.7), '8 h')
  const n = (d, min, t = 1) => ({ d, de: '23:00', a: '07:00', min, t })
  assert.deepEqual(L.promedioSueno([n('2026-12-21', 60), n('2026-12-22', 400), n('2026-12-28', 500)], '2026-12-28'), { n: 2, min: 450 })
  assert.equal(L.promedioSueno([], '2026-12-28'), null)
  const base = { v: 1, routine: [], sessions: [], body: [], meals: {}, created: 1 }
  const r = igual({ ...base, sueno: [n('2026-12-27', 400), n('2026-12-28', 420)] }, { ...base, sueno: [n('2026-12-28', 480, 5)] })
  assert.deepEqual(r.sueno.map(x => x.min), [400, 480])
  // Un celular con la versión anterior no trae sueño: no se pierde. Y lo borrado no vuelve
  assert.equal(igual(r, base).sueno.length, 2)
  assert.deepEqual(igual(r, { ...base, borrados: { 'n:2026-12-28': 9 } }).sueno.map(x => x.d), ['2026-12-27'])
  assert.ok(L.respaldoValido(base) && !L.respaldoValido({ ...base, sueno: [{ d: 1 }] }))
})

test('rutina mixta: lunes a viernes, abdomen y cardio cada día, todo con guía', () => {
  const r = L.rutinaMixta(), abdomen = ['plancha', 'plancha-lateral', 'dead-bug', 'crunch-inverso', 'crunch-bicicleta', 'abs-polea']
  assert.deepEqual(r.map(d => d.dow), [1, 2, 3, 4, 5])
  for (const d of r) {
    assert.ok(d.exs.some(e => abdomen.includes(e.id)) && d.exs.at(-1).min >= 1200, d.name)
    for (const e of d.exs) { const g = L.guia(e.name); assert.ok(g?.id === e.id && g.texto && g.video, e.name) }
  }
  // El cardio completo sube de a 1 minuto, no de a 5 segundos
  const c = r[0].exs.at(-1), u = { ex: { ...c, sets: [{ r: 1800, done: true }] } }
  assert.equal(L.planificar(c, u).sets[0].r, 1860)
  assert.equal(L.planificar(c, { ex: { ...c, sets: [{ r: 1250, done: true }] } }).sets[0].r, 1250)
})

test('ritmo cuando la meta es bajar', () => {
  const r = kg => L.ritmo([{ d: '2026-12-28', kg: 80 }, { d: '2027-01-12', kg }], true).estado
  assert.deepEqual([80.4, 80, 79.7, 79.2, 78].map(r), ['nada', 'nada', 'lento', 'meta', 'rapido'])
})

test('peso objetivo: lo que falta, avance y días', () => {
  const o = { kg: 80, desde: 85, fecha: '2027-02-10' }
  assert.deepEqual(L.avanceMeta(o, 85, '2027-01-10'), { faltan: 5, lista: false, parte: 0, dias: 31 })
  assert.deepEqual(L.avanceMeta(o, 82.5, '2027-02-10'), { faltan: 2.5, lista: false, parte: .5, dias: 0 })
  assert.deepEqual(L.avanceMeta(o, 86, '2027-02-11'), { faltan: 6, lista: false, parte: 0, dias: -1 })
  assert.ok(L.avanceMeta(o, 79.8, '2027-02-01').lista)
  assert.equal(L.avanceMeta({ kg: 60, desde: 55, fecha: '2027-02-10' }, 56, '2027-01-10').faltan, 4)
})

test('IMC y cintura: rangos, sincronización y versiones anteriores', () => {
  assert.deepEqual(L.imc(80, 180), { v: 24.7, rango: 'en el rango normal' })
  assert.deepEqual([50, 81, 98].map(k => L.imc(k, 180).rango), ['bajo el rango normal', 'sobre el rango normal', 'muy sobre el rango normal'])
  const base = { v: 1, routine: [], sessions: [], body: [], meals: {}, created: 1, cfgT: 3 }, c = (d, cm, t = 1) => ({ d, cm, t })
  const r = igual({ ...base, altura: 180, cintura: [c('2027-01-04', 90)] }, { ...base, cintura: [c('2027-01-04', 89, 5), c('2027-01-11', 88)] })
  assert.deepEqual(r.cintura.map(x => x.cm), [89, 88])
  // Un celular con la versión anterior no borra la estatura ni las medidas
  assert.equal(igual(r, base).altura, 180); assert.equal(igual(r, base).cintura.length, 2)
  assert.equal(igual(r, { ...base, borrados: { 'c:2027-01-11': 9 } }).cintura.length, 1)
  assert.ok(!L.respaldoValido({ ...base, cintura: [{ d: 1 }] }))
})

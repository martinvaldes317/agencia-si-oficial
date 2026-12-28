// API de sincronización de /gym. Una sola persona, una clave (GYM_CLAVE en .env).
// Guarda el estado completo con número de revisión; la fusión la hace la app.
const path = require('path')
const http = require('http')
const crypto = require('crypto')
try { process.loadEnvFile(path.join(__dirname, '.env')) } catch { /* variables ya definidas */ }
const { GYM_CLAVE, GYM_SECRETO } = process.env
if (!GYM_CLAVE || !GYM_SECRETO) { console.error('Faltan GYM_CLAVE o GYM_SECRETO en .env'); process.exit(1) }
const db = require('./db')

const MAX = 8 * 1024 * 1024
const firma = t => crypto.createHmac('sha256', GYM_SECRETO).update(t).digest('hex')
const iguales = (a, b) => crypto.timingSafeEqual(Buffer.from(firma(a)), Buffer.from(firma(b)))
// Cambiar GYM_CLAVE desconecta todos los dispositivos
const TOKEN = firma('token:' + GYM_CLAVE)

const listo = (async () => {
  await db.query('CREATE TABLE IF NOT EXISTS gym_estado (id INT PRIMARY KEY, rev INT NOT NULL, data LONGTEXT NULL, updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP) CHARACTER SET utf8mb4')
  await db.query('CREATE TABLE IF NOT EXISTS gym_historial (dia DATE PRIMARY KEY, rev INT NOT NULL, data LONGTEXT NOT NULL) CHARACTER SET utf8mb4')
  await db.query('INSERT IGNORE INTO gym_estado (id, rev, data) VALUES (1, 0, NULL)')
})()
listo.catch(e => { console.error('Base de datos:', e.code || e.message); process.exit(1) })

const error = (code, msg) => Object.assign(new Error(msg), { code })
async function cuerpo(req) {
  const partes = []; let n = 0
  for await (const p of req) { n += p.length; if (n > MAX) throw error(413, 'Demasiado grande'); partes.push(p) }
  try { return JSON.parse(Buffer.concat(partes).toString('utf8')) } catch { throw error(400, 'JSON inválido') }
}
const valido = d => !!d && d.v === 1 && ['routine', 'sessions', 'body'].every(k => Array.isArray(d[k]))
async function actual() {
  const [[f]] = await db.query('SELECT rev, data FROM gym_estado WHERE id = 1')
  return { rev: f.rev, data: f.data ? JSON.parse(f.data) : null }
}

async function atender(req) {
  const url = new URL(req.url, 'http://x'), ruta = url.pathname.replace(/^\/gym\/api/, '').replace(/\/$/, '')
  if (req.method === 'POST' && ruta === '/entrar') {
    const { clave } = await cuerpo(req) || {}
    if (typeof clave !== 'string' || !iguales(clave.trim().toLowerCase(), GYM_CLAVE)) {
      await new Promise(r => setTimeout(r, 700))
      throw error(401, 'Clave incorrecta')
    }
    return { token: TOKEN }
  }
  if (ruta !== '/estado') throw error(404, 'No existe')
  if (!iguales((req.headers.authorization || '').replace(/^Bearer /, ''), TOKEN)) throw error(401, 'Vuelve a conectar')
  await listo
  if (req.method === 'GET') return actual()
  if (req.method !== 'POST') throw error(405, 'Método no permitido')
  const { rev, data } = await cuerpo(req) || {}
  if (!Number.isInteger(rev) || !valido(data)) throw error(400, 'Datos inválidos')
  const txt = JSON.stringify(data)
  const [r] = await db.query('UPDATE gym_estado SET data = ?, rev = rev + 1 WHERE id = 1 AND rev = ?', [txt, rev])
  if (!r.affectedRows) throw error(409, 'Otro dispositivo guardó antes')
  // Copia diaria por 60 días, por si algo sale mal
  await db.query('INSERT INTO gym_historial (dia, rev, data) VALUES (CURDATE(), ?, ?) ON DUPLICATE KEY UPDATE rev = VALUES(rev), data = VALUES(data)', [rev + 1, txt])
  await db.query('DELETE FROM gym_historial WHERE dia < CURDATE() - INTERVAL 60 DAY')
  return { rev: rev + 1 }
}

http.createServer(async (req, res) => {
  let code = 200, out
  try { out = await atender(req) } catch (e) {
    code = Number.isInteger(e.code) ? e.code : 500
    if (code === 500) console.error(req.method, e.code || '', e.message)
    out = { error: code === 500 ? 'Error del servidor' : e.message }
  }
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(out))
}).listen(process.env.PORT || 3000)

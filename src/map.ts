/**
 * El mapa de una app: ESPACIO → MÓDULOS → COMPONENTES.
 *
 * Es lo que deja que una plataforma (Gandia hoy, cualquiera mañana) abra tu app
 * entera, un módulo o un componente suelto, dentro de su propia pantalla, sin
 * adivinar nada. La app dice qué tiene y dónde se abre cada cosa; la plataforma
 * lo muestra.
 *
 * ── Reglas del contrato ──────────────────────────────────────────────────────
 *  - El mapa es un CATÁLOGO: qué existe y dónde se abre. Nunca datos de nadie.
 *    Por eso se puede servir sin sesión.
 *  - `para` es una PISTA para que la plataforma no muestre lo que no aplica
 *    (una escuela no ve «Contratación»). La AUTORIDAD sigue siendo tu app: al
 *    abrir un componente, tu servidor decide si esa persona lo puede ver.
 *  - `abrir` es siempre una ruta interna de tu app (empieza con «/»). La
 *    plataforma la abre con la sesión ya puesta (handoff) y le agrega
 *    `vaia_embed=1` para que tu app se pinte sin su menú ni su barra.
 *
 * Dónde se sirve: en `MAP_PATH` (GET, JSON), o en el `map.endpoint` que declares
 * en `defineCapability`. Si una app no lo sirve, la plataforma lo infiere de tu
 * código (Shazam) con menos precisión.
 */

export const MAP_SCHEMA = 'vaia.map/1' as const

/** Ruta por defecto donde una app sirve su mapa. */
export const MAP_PATH = '/api/vaia/mapa'

/** Parámetro que la plataforma agrega al abrir algo embebido: la app se pinta sin su armazón. */
export const EMBED_PARAM = 'vaia_embed'

/**
 * Para quién es algo, en términos de la institución que lo usa. Es lo único que
 * la plataforma sabe de antemano de quien abre (sus puestos internos los sabe tu app).
 */
export type MapAudience = 'empresa' | 'escuela' | 'organizacion' | 'gobierno' | 'salud' | 'persona'
export const MAP_AUDIENCES: readonly MapAudience[] = ['empresa', 'escuela', 'organizacion', 'gobierno', 'salud', 'persona']

/**
 * Cómo se muestra:
 *  - `componente`: una pieza que cabe en una tarjeta o un panel.
 *  - `pantalla`: un lugar con vida propia (un chat, un feed); se abre a todo el alto.
 */
export type MapForm = 'componente' | 'pantalla'

export interface MapComponent {
  /** Único dentro del mapa. Minúsculas, números y guiones. */
  id: string
  nombre: string
  /** Una línea, en palabras de cualquier persona. */
  que?: string | undefined
  /** Ruta interna de tu app que abre SOLO esto. */
  abrir: string
  forma?: MapForm | undefined
  /** Sin esto, es para todos. */
  para?: MapAudience[] | undefined
  /** Si el nombre cambia según quién lo ve (ej. «Acuerdos de la organización»). */
  nombres?: Partial<Record<MapAudience, string>> | undefined
}

export interface MapModule {
  id: string
  nombre: string
  que?: string | undefined
  para?: MapAudience[] | undefined
  nombres?: Partial<Record<MapAudience, string>> | undefined
  componentes: MapComponent[]
}

export interface VaiaMap {
  schema: typeof MAP_SCHEMA
  espacio: {
    nombre: string
    /** Ruta interna con la que se abre el espacio entero. */
    entrada: string
    que?: string | undefined
  }
  modulos: MapModule[]
  /** ISO. Cuándo lo generó la app (la plataforma decide cada cuánto lo vuelve a leer). */
  generado?: string | undefined
}

/** Config de `defineCapability`: dónde sirve tu app su mapa. */
export interface MapConfig {
  /** Ruta interna (GET → VaiaMap). Por defecto `MAP_PATH`. */
  endpoint?: string | undefined
}

const ID = /^[a-z0-9][a-z0-9-]{0,63}$/
const esRutaInterna = (r: unknown): r is string =>
  typeof r === 'string' && r.startsWith('/') && !r.startsWith('//') && !r.startsWith('/\\') && r.length <= 512 && !/[\u0000-\u001f\u007f]/.test(r)

function revisarPara(para: unknown, donde: string, errores: string[]) {
  if (para === undefined) return
  if (!Array.isArray(para) || para.length === 0) { errores.push(`${donde}: 'para' debe ser una lista no vacía`); return }
  for (const a of para) if (!MAP_AUDIENCES.includes(a as MapAudience)) errores.push(`${donde}: audiencia desconocida '${String(a)}'`)
}

function revisarNombres(nombres: unknown, donde: string, errores: string[]) {
  if (nombres === undefined) return
  if (typeof nombres !== 'object' || nombres === null) { errores.push(`${donde}: 'nombres' debe ser un objeto`); return }
  for (const [a, n] of Object.entries(nombres)) {
    if (!MAP_AUDIENCES.includes(a as MapAudience)) errores.push(`${donde}: audiencia desconocida en 'nombres': '${a}'`)
    if (typeof n !== 'string' || !n.trim()) errores.push(`${donde}: nombre vacío para '${a}'`)
  }
}

/** Errores del mapa (vacío = válido). Lo usan la app al generarlo y la plataforma al leerlo. */
export function validateMap(map: unknown): string[] {
  const errores: string[] = []
  const m = map as Partial<VaiaMap> | null
  if (!m || typeof m !== 'object') return ['el mapa no es un objeto']
  if (m.schema !== MAP_SCHEMA) errores.push(`'schema' debe ser '${MAP_SCHEMA}'`)
  if (!m.espacio || typeof m.espacio.nombre !== 'string' || !m.espacio.nombre.trim()) errores.push(`'espacio.nombre' es obligatorio`)
  if (m.espacio && !esRutaInterna(m.espacio.entrada)) errores.push(`'espacio.entrada' debe ser una ruta interna (empieza con «/»)`)
  if (!Array.isArray(m.modulos)) return [...errores, `'modulos' debe ser una lista`]

  const modulos = new Set<string>()
  const componentes = new Set<string>()
  for (const [i, mod] of m.modulos.entries()) {
    const donde = `modulos[${i}]${mod?.id ? ` (${mod.id})` : ''}`
    if (!mod || typeof mod !== 'object') { errores.push(`${donde}: no es un objeto`); continue }
    if (!ID.test(mod.id ?? '')) errores.push(`${donde}: 'id' inválido (minúsculas, números y guiones)`)
    else if (modulos.has(mod.id)) errores.push(`${donde}: 'id' repetido`)
    else modulos.add(mod.id)
    if (typeof mod.nombre !== 'string' || !mod.nombre.trim()) errores.push(`${donde}: 'nombre' es obligatorio`)
    revisarPara(mod.para, donde, errores)
    revisarNombres(mod.nombres, donde, errores)
    if (!Array.isArray(mod.componentes)) { errores.push(`${donde}: 'componentes' debe ser una lista`); continue }
    for (const [j, c] of mod.componentes.entries()) {
      const dc = `${donde}.componentes[${j}]${c?.id ? ` (${c.id})` : ''}`
      if (!c || typeof c !== 'object') { errores.push(`${dc}: no es un objeto`); continue }
      if (!ID.test(c.id ?? '')) errores.push(`${dc}: 'id' inválido`)
      else if (componentes.has(c.id)) errores.push(`${dc}: 'id' repetido en el mapa`)
      else componentes.add(c.id)
      if (typeof c.nombre !== 'string' || !c.nombre.trim()) errores.push(`${dc}: 'nombre' es obligatorio`)
      if (!esRutaInterna(c.abrir)) errores.push(`${dc}: 'abrir' debe ser una ruta interna (empieza con «/»)`)
      if (c.forma !== undefined && c.forma !== 'componente' && c.forma !== 'pantalla') errores.push(`${dc}: 'forma' debe ser 'componente' o 'pantalla'`)
      revisarPara(c.para, dc, errores)
      revisarNombres(c.nombres, dc, errores)
    }
  }
  return errores
}

/** Arma el mapa y lo valida: revienta en el escritorio del desarrollador, no frente al usuario. */
export function defineMap(map: Omit<VaiaMap, 'schema'> & { schema?: typeof MAP_SCHEMA }): VaiaMap {
  const completo: VaiaMap = { ...map, schema: MAP_SCHEMA }
  const errores = validateMap(completo)
  if (errores.length > 0) throw new Error(`[@vaia/sdk] defineMap: mapa inválido:\n  - ${errores.join('\n  - ')}`)
  return completo
}

/** Lo que le toca ver a una audiencia: quita lo que no es suyo y pone los nombres que le corresponden. */
export function mapFor(map: VaiaMap, audiencia: MapAudience | null): VaiaMap {
  const ve = (para?: MapAudience[]) => !para || !audiencia || para.includes(audiencia)
  const nombre = (n: string, nombres?: Partial<Record<MapAudience, string>>) => (audiencia && nombres?.[audiencia]) || n
  return {
    ...map,
    modulos: map.modulos
      .filter(m => ve(m.para))
      .map(m => ({
        ...m,
        nombre: nombre(m.nombre, m.nombres),
        componentes: m.componentes.filter(c => ve(c.para)).map(c => ({ ...c, nombre: nombre(c.nombre, c.nombres) })),
      }))
      .filter(m => m.componentes.length > 0),
  }
}

/** La ruta embebida: la misma ruta con `vaia_embed=1`. */
export function embedPath(ruta: string): string {
  const [base, hash = ''] = ruta.split('#')
  const sep = base!.includes('?') ? '&' : '?'
  return `${base}${sep}${EMBED_PARAM}=1${hash ? `#${hash}` : ''}`
}

/** Del lado de la app: ¿me están mostrando embebida dentro de una plataforma? */
export function isEmbedded(search: string | URLSearchParams): boolean {
  const sp = typeof search === 'string' ? new URLSearchParams(search) : search
  return sp.get(EMBED_PARAM) === '1'
}

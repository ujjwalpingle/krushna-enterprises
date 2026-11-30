import type { Customer, Doc, Product, ServiceVisit, Settings } from './types'
import { DEFAULT_SETTINGS } from './defaults'
import { financialYear, formatNumber } from './numbering'
import { isCloud, supabase } from './supabase'

/**
 * Storage. With VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY set it uses the Supabase
 * database (shared, persistent); otherwise browser localStorage. Every function is
 * async and goes through a Repo interface so the screens never know which.
 */
const NS = 'krushna:'
const DATA_KEYS = ['customers', 'products', 'docs', 'services', 'settings', 'counters']

function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(NS + key)
    return v ? (JSON.parse(v) as T) : fallback
  } catch {
    return fallback
  }
}
function store(key: string, value: unknown) {
  localStorage.setItem(NS + key, JSON.stringify(value))
}

export const newId = (): string => crypto.randomUUID()

export type Repo<T extends { id: string }> = {
  list(): Promise<T[]>
  get(id: string): Promise<T | undefined>
  save(item: T): Promise<T>
  remove(id: string): Promise<void>
}

function createCloudRepo<T extends { id: string }>(table: string): Repo<T> {
  const db = () => supabase!
  const fail = (e: { message: string } | null) => { if (e) throw new Error(e.message) }
  return {
    async list() {
      // The database returns a limited number of rows per request, so read in pages until one comes back empty.
      const out: T[] = []
      for (;;) {
        const { data, error } = await db().from(table).select('data').order('created_at').order('id').range(out.length, out.length + 999)
        fail(error)
        if (!data?.length) return out
        out.push(...data.map((r) => r.data as T))
      }
    },
    async get(id) {
      const { data, error } = await db().from(table).select('data').eq('id', id).maybeSingle()
      fail(error)
      return (data?.data as T | undefined) ?? undefined
    },
    async save(item) {
      const { error } = await db().from(table).upsert({ id: item.id, data: item })
      fail(error)
      return item
    },
    async remove(id) {
      const { error } = await db().from(table).delete().eq('id', id)
      fail(error)
    },
  }
}

function createRepo<T extends { id: string }>(name: string, table = name): Repo<T> {
  if (isCloud) return createCloudRepo<T>(table)
  return {
    async list() {
      return load<T[]>(name, [])
    },
    async get(id) {
      return load<T[]>(name, []).find((x) => x.id === id)
    },
    async save(item) {
      const all = load<T[]>(name, [])
      const i = all.findIndex((x) => x.id === item.id)
      if (i >= 0) all[i] = item
      else all.push(item)
      store(name, all)
      return item
    },
    async remove(id) {
      store(name, load<T[]>(name, []).filter((x) => x.id !== id))
    },
  }
}

export const customersRepo = createRepo<Customer>('customers')
export const productsRepo = createRepo<Product>('products')
export const servicesRepo = createRepo<ServiceVisit>('services')
export const docsRepo = createRepo<Doc>('docs', 'documents')

export async function getSettings(): Promise<Settings> {
  if (isCloud) {
    const { data } = await supabase!.from('settings').select('data').eq('id', 1).maybeSingle()
    return { ...DEFAULT_SETTINGS, ...((data?.data as Partial<Settings> | undefined) ?? {}) }
  }
  return { ...DEFAULT_SETTINGS, ...load<Partial<Settings>>('settings', {}) }
}
export async function saveSettings(s: Settings): Promise<void> {
  if (isCloud) {
    const { error } = await supabase!.from('settings').upsert({ id: 1, data: s })
    if (error) throw new Error(error.message)
    return
  }
  store('settings', s)
}

/** Next number in a named sequence (never reused, even after deletes). */
export async function nextSequence(key: string): Promise<number> {
  if (isCloud) {
    const { data, error } = await supabase!.rpc('next_sequence', { k: key })
    if (error) throw new Error(error.message)
    return data as number
  }
  const counters = load<Record<string, number>>('counters', {})
  const n = (counters[key] ?? 0) + 1
  counters[key] = n
  store('counters', counters)
  return n
}

/** Allocates the next document number, e.g. INV-2025-26-001 (restarts each financial year). */
export async function allocateNumber(prefix: string, dateISO: string): Promise<string> {
  const seq = await nextSequence(`${prefix}-${financialYear(dateISO)}`)
  return formatNumber(prefix, dateISO, seq)
}

/** Everything in the store in use (cloud database or this browser), in the format importBackup reads. Throws rather than return a partial backup. */
export async function exportBackup(): Promise<string> {
  const [customers, products, docs, services] = await Promise.all([customersRepo.list(), productsRepo.list(), docsRepo.list(), servicesRepo.list()])
  let settings: unknown = load('settings', null)
  let counters: unknown = load('counters', {})
  if (isCloud) {
    const st = await supabase!.from('settings').select('data').eq('id', 1).maybeSingle()
    const ct = await supabase!.from('counters').select('key, value')
    const error = st.error ?? ct.error
    if (error) throw new Error(error.message)
    settings = st.data?.data ?? null
    counters = Object.fromEntries((ct.data ?? []).map((r) => [r.key, r.value]))
  }
  return JSON.stringify({ app: 'krushna-enterprises', version: 1, exportedAt: new Date().toISOString(), customers, products, docs, services, settings, counters }, null, 2)
}

export function importBackup(json: string): void {
  const data = JSON.parse(json) as Record<string, unknown>
  if (data.app !== 'krushna-enterprises') throw new Error('Not a Krushna Enterprises backup file')
  for (const k of DATA_KEYS) if (data[k] != null) store(k, data[k])
}

/** Copies everything saved in this browser into the cloud database (one-time migration). */
export async function importLocalToCloud(): Promise<string> {
  if (!isCloud) throw new Error('Cloud database is not configured.')
  const tables: [string, string][] = [['customers', 'customers'], ['products', 'products'], ['docs', 'documents'], ['services', 'services']]
  const counts: string[] = []
  for (const [key, table] of tables) {
    const rows = load<{ id: string }[]>(key, [])
    if (rows.length) {
      const { error } = await supabase!.from(table).upsert(rows.map((r) => ({ id: r.id, data: r })))
      if (error) throw new Error(error.message)
    }
    counts.push(`${rows.length} ${table}`)
  }
  const st = load<Partial<Settings> | null>('settings', null)
  if (st) await saveSettings({ ...DEFAULT_SETTINGS, ...st })
  // Keep numbering continuous: the cloud counter must never fall behind the local one.
  const counters = load<Record<string, number>>('counters', {})
  for (const [key, local] of Object.entries(counters)) {
    const { data: cur } = await supabase!.from('counters').select('value').eq('key', key).maybeSingle()
    if (!cur || cur.value < local) await supabase!.from('counters').upsert({ key, value: local })
  }
  return `Imported ${counts.join(', ')}.`
}

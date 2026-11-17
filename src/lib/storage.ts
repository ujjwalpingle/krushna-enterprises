import type { Customer, Doc, Product, Settings } from './types'
import { DEFAULT_SETTINGS } from './defaults'
import { financialYear, formatNumber } from './numbering'

/**
 * Local-only storage (browser localStorage). Every function is async and goes
 * through a Repo interface so a Supabase implementation can replace this later
 * without touching the screens.
 */
const NS = 'krushna:'
const DATA_KEYS = ['customers', 'products', 'docs', 'settings', 'counters']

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

function createRepo<T extends { id: string }>(name: string): Repo<T> {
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
export const docsRepo = createRepo<Doc>('docs')

export async function getSettings(): Promise<Settings> {
  return { ...DEFAULT_SETTINGS, ...load<Partial<Settings>>('settings', {}) }
}
export async function saveSettings(s: Settings): Promise<void> {
  store('settings', s)
}

/** Next number in a named sequence (never reused, even after deletes). */
export async function nextSequence(key: string): Promise<number> {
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

export function exportBackup(): string {
  const out: Record<string, unknown> = { app: 'krushna-enterprises', version: 1 }
  for (const k of DATA_KEYS) out[k] = load(k, null)
  return JSON.stringify(out, null, 2)
}

export function importBackup(json: string): void {
  const data = JSON.parse(json) as Record<string, unknown>
  if (data.app !== 'krushna-enterprises') throw new Error('Not a Krushna Enterprises backup file')
  for (const k of DATA_KEYS) if (data[k] != null) store(k, data[k])
}

import { useCallback, useState, type ReactNode } from 'react'
import { Button, Field, Modal, PageHeader, SearchBar, inputCls, useList } from './ui'
import type { Repo } from '../lib/storage'

export type FieldDef<T> = { key: keyof T & string; label: string; type?: 'text' | 'number' | 'textarea'; list?: boolean; /** Percentages to pick from in a dropdown. */ options?: number[] }

export default function CrudPage<T extends { id: string }>({
  title, noun, repo, fields, blank, required, extra, toolbar,
}: { title: string; noun: string; repo: Repo<T>; fields: FieldDef<T>[]; blank: () => T; required: keyof T & string; extra?: (it: T) => ReactNode; toolbar?: (reload: () => void) => ReactNode }) {
  const load = useCallback(() => repo.list(), [repo])
  const { items, reload } = useList(load)
  const [edit, setEdit] = useState<T | null>(null)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const shown = items?.filter((it) => !q.trim() || fields.some((f) => String(it[f.key] ?? '').toLowerCase().includes(q.trim().toLowerCase())))

  async function save() {
    if (!edit) return
    if (!String(edit[required] ?? '').trim()) return setErr('Name is required.')
    await repo.save(edit)
    setEdit(null); setErr(''); reload()
  }

  return (
    <div>
      <PageHeader title={title}>{toolbar?.(reload)}<Button onClick={() => setEdit(blank())}>+ Add {noun}</Button></PageHeader>
      <SearchBar value={q} onChange={setQ} placeholder={`Search ${noun}s…`} />
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
            <tr>{fields.filter((f) => f.list).map((f) => <th key={f.key} className="px-4 py-2.5">{f.label}</th>)}<th /></tr>
          </thead>
          <tbody>
            {shown?.map((it) => (
              <tr key={it.id} className="border-t border-slate-100 transition hover:bg-slate-50">
                {fields.filter((f) => f.list).map((f) => <td key={f.key} className="px-4 py-2.5">{String(it[f.key] ?? '')}</td>)}
                <td className="space-x-2 whitespace-nowrap px-4 py-2.5 text-right">
                  {extra?.(it)}
                  <Button variant="secondary" onClick={() => setEdit(it)}>Edit</Button>
                  <Button variant="danger" onClick={async () => { if (confirm(`Delete this ${noun}?`)) { await repo.remove(it.id); reload() } }}>Delete</Button>
                </td>
              </tr>
            ))}
            {shown?.length === 0 && <tr><td className="px-3 py-6 text-center text-slate-600" colSpan={9}>{q ? `No ${noun}s match “${q}”.` : `No ${noun}s yet.`}</td></tr>}
          </tbody>
        </table>
      </div>
      {edit && (
        <Modal title={`${noun[0].toUpperCase()}${noun.slice(1)}`} onClose={() => setEdit(null)}>
          <div className="space-y-3">
            {fields.map((f) => (
              <Field key={f.key} label={f.label}>
                {f.options ? (
                  // A saved value that is not in the list stays selectable, so editing never changes it silently.
                  <select className={inputCls} value={String(edit[f.key])} onChange={(e) => setEdit({ ...edit, [f.key]: Number(e.target.value) })}>
                    {[...new Set([...f.options, Number(edit[f.key])])].sort((a, b) => a - b).map((o) => <option key={o} value={o}>{o}%</option>)}
                  </select>
                ) : f.type === 'textarea' ? (
                  <textarea rows={3} className={inputCls} value={String(edit[f.key] ?? '')} onChange={(e) => setEdit({ ...edit, [f.key]: e.target.value })} />
                ) : (
                  <input
                    className={inputCls} type={f.type === 'number' ? 'number' : 'text'} step="any"
                    value={String(edit[f.key] ?? '')}
                    onChange={(e) => setEdit({ ...edit, [f.key]: f.type === 'number' ? Number(e.target.value) : e.target.value })}
                  />
                )}
              </Field>
            ))}
            {err && <p className="text-sm text-red-700">{err}</p>}
            <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={save}>Save</Button></div>
          </div>
        </Modal>
      )}
    </div>
  )
}

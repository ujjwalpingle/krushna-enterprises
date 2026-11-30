import { useEffect, useState } from 'react'
import { exportBackup, getSettings, importLocalToCloud, saveSettings } from '../lib/storage'
import { isCloud } from '../lib/supabase'
import { loadSampleData } from '../lib/sample'
import { today } from '../lib/defaults'
import { Button, Field, PageHeader, inputCls } from '../components/ui'
import type { Settings } from '../lib/types'

const FIELDS: [keyof Settings, string, boolean?][] = [
  ['businessName', 'Business name'], ['address', 'Address'], ['phone', 'Phone'], ['email', 'Email'],
  ['gstin', 'GSTIN'], ['tagline', 'Tagline (under header on quotations)', true], ['state', 'State (for CGST/SGST vs IGST)'], ['bankName', 'Bank name'],
  ['bankAccount', 'Account number'], ['ifsc', 'IFSC'], ['bankBranch', 'Branch'],
  ['invoicePrefix', 'Invoice number prefix'], ['quotationPrefix', 'Quotation number prefix'],
  ['declaration', 'Invoice declaration', true], ['quotationTerms', 'Quotation terms (optional)', true],
]

async function downloadBackup() {
  const url = URL.createObjectURL(new Blob([await exportBackup()], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `Krushna Enterprises backup ${today()}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export default function SettingsPage() {
  const [s, setS] = useState<Settings | null>(null)
  const [msg, setMsg] = useState('')
  const [backupMsg, setBackupMsg] = useState('')
  useEffect(() => { getSettings().then(setS) }, [])
  if (!s) return null
  return (
    <div className="max-w-2xl">
      <PageHeader title="Settings" />
      <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
        {FIELDS.map(([k, label, area]) => (
          <Field key={k} label={label}>
            {area
              ? <textarea rows={3} className={inputCls} value={s[k]} onChange={(e) => setS({ ...s, [k]: e.target.value })} />
              : <input className={inputCls} value={s[k]} onChange={(e) => setS({ ...s, [k]: e.target.value })} />}
          </Field>
        ))}
        <div className="flex items-center gap-3">
          <Button onClick={async () => { await saveSettings(s); setMsg('Saved.') }}>Save settings</Button>
          <Button variant="secondary" onClick={async () => { if (confirm('Add the sample customer, products and quotation?')) { await loadSampleData(); setMsg('Sample data added.') } }}>Load sample data</Button>
          {isCloud && <Button variant="secondary" onClick={async () => {
            if (!confirm('Copy the data saved in THIS browser into the cloud database?')) return
            try { setMsg(await importLocalToCloud()) } catch (e) { setMsg(`Failed: ${(e as Error).message}`) }
          }}>Import this browser's data</Button>}
          <span className="text-sm text-green-700">{msg}</span>
        </div>
      </div>
      <div className="mt-4 space-y-2 rounded-lg border border-slate-200 bg-white p-4">
        <div className="text-sm font-medium text-slate-700">Backup</div>
        <p className="text-sm text-slate-600">Downloads one file with customers, products, quotations, invoices, payments, service visits and settings. It contains customer and bank details, so keep it somewhere private.</p>
        <Button variant="secondary" onClick={async () => {
          setBackupMsg('Preparing backup…')
          try { await downloadBackup(); setBackupMsg('Backup downloaded.') } catch (e) { setBackupMsg(`Backup failed: ${(e as Error).message}`) }
        }}>Download full backup</Button>
        <span className="ml-3 text-sm text-slate-600">{backupMsg}</span>
      </div>
    </div>
  )
}

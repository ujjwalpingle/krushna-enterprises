import { useState } from 'react'
import CrudPage from '../components/CrudPage'
import { Button } from '../components/ui'
import { STANDARD_PRODUCTS } from '../lib/catalog'
import { productsRepo, newId } from '../lib/storage'
import type { Product } from '../lib/types'

// 12% is kept for products saved with the old rate.
const GST_RATES = [0, 5, 12, 18, 40]

export default function Products() {
  const [msg, setMsg] = useState('')
  async function addStandard(reload: () => void) {
    const have = new Set((await productsRepo.list()).map((p) => p.name.trim().toLowerCase()))
    const fresh = STANDARD_PRODUCTS.filter((p) => !have.has(p.name.toLowerCase()))
    if (!fresh.length) return setMsg('All standard items are already added.')
    if (!confirm(`Add ${fresh.length} standard solar items (price 0, set prices afterwards)?`)) return
    for (const p of fresh) await productsRepo.save({ id: newId(), ...p })
    setMsg(`Added ${fresh.length} items. Now set their prices.`)
    reload()
  }
  return (
    <>
      {msg && <p className="mb-3 rounded-lg bg-brand-50 p-2 text-sm text-brand-700">{msg}</p>}
      <CrudPage<Product> title="Products" noun="product" repo={productsRepo} required="name"
        toolbar={(reload) => <Button variant="secondary" onClick={() => addStandard(reload)}>Add standard solar items</Button>}
        blank={() => ({ id: newId(), name: '', hsn: '', unit: 'Nos', price: 0, gstRate: 18 })}
        fields={[
          { key: 'name', label: 'Name', list: true },
          { key: 'hsn', label: 'HSN/SAC', list: true },
          { key: 'unit', label: 'Unit', list: true },
          { key: 'price', label: 'Price (INR, excl. GST)', type: 'number', list: true },
          { key: 'gstRate', label: 'GST %', options: GST_RATES, list: true },
        ]} />
    </>
  )
}

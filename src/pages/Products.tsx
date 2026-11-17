import CrudPage from '../components/CrudPage'
import { productsRepo, newId } from '../lib/storage'
import type { Product } from '../lib/types'

export default function Products() {
  return (
    <CrudPage<Product> title="Products" noun="product" repo={productsRepo} required="name"
      blank={() => ({ id: newId(), name: '', hsn: '', unit: 'Nos', price: 0, gstRate: 18 })}
      fields={[
        { key: 'name', label: 'Name', list: true },
        { key: 'hsn', label: 'HSN/SAC', list: true },
        { key: 'unit', label: 'Unit', list: true },
        { key: 'price', label: 'Price (INR, excl. GST)', type: 'number', list: true },
        { key: 'gstRate', label: 'GST %', type: 'number', list: true },
      ]} />
  )
}

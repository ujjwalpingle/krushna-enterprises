import { Link } from 'react-router-dom'
import { Button } from '../components/ui'
import CrudPage from '../components/CrudPage'
import { customersRepo, newId } from '../lib/storage'
import type { Customer } from '../lib/types'

export default function Customers() {
  return (
    <CrudPage<Customer> title="Customers" noun="customer" repo={customersRepo} required="name"
      extra={(c) => <Link to={`/quotations/new?customer=${c.id}`}><Button>New quotation</Button></Link>}
      blank={() => ({ id: newId(), name: '', address: '', state: 'Maharashtra', phone: '', email: '', gstin: '' })}
      fields={[
        { key: 'name', label: 'Name', list: true },
        { key: 'address', label: 'Address', type: 'textarea' },
        { key: 'state', label: 'State', list: true },
        { key: 'phone', label: 'Phone', list: true },
        { key: 'email', label: 'Email' },
        { key: 'gstin', label: 'GSTIN', list: true },
      ]} />
  )
}

import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import { useAuth } from './lib/auth'
import Customers from './pages/Customers'
import Dashboard from './pages/Dashboard'
import DocEditor from './pages/DocEditor'
import Documents from './pages/Documents'
import Login from './pages/Login'
import Products from './pages/Products'
import Services from './pages/Services'
import Settings from './pages/Settings'

function RequireAuth() {
  const loc = useLocation()
  const ok = useAuth()
  if (ok === undefined) return <p className="p-6 text-slate-500">Loading…</p>
  return ok ? <Layout /> : <Navigate to="/login" replace state={{ from: loc.pathname }} />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<RequireAuth />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/products" element={<Products />} />
        <Route path="/quotations" element={<Documents kind="quotation" />} />
        <Route path="/quotations/:id" element={<DocEditor kind="quotation" />} />
        <Route path="/invoices" element={<Documents kind="invoice" />} />
        <Route path="/invoices/:id" element={<DocEditor kind="invoice" />} />
        <Route path="/services" element={<Services />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

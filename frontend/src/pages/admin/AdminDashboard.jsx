import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminLayout from '../../components/AdminLayout.jsx'
import { getAdminDashboardSummary } from '../../api/adminService.js'
import Toast from '../../components/Toast.jsx'

export default function AdminDashboard() {
  const [summary, setSummary] = useState(null)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    getAdminDashboardSummary()
      .then((data) => setSummary(data))
      .catch((error) => setToast({ type: 'error', message: error.message || 'Khong the tai admin dashboard.' }))
  }, [])

  const cards = [
    { title: 'Tong users', value: summary?.total_users ?? '--', to: '/admin/users' },
    { title: 'User khong active', value: summary?.unverified_users ?? '--', to: '/admin/users?status_group=not_active' },
    { title: 'Tong companies', value: summary?.total_companies ?? '--', to: '/admin/companies' },
    { title: 'Company chua verify', value: summary?.unverified_companies ?? '--', to: '/admin/companies?verified=false' },
    { title: 'Tong jobs', value: summary?.total_jobs ?? '--', to: '/admin/jobs' },
    { title: 'Open jobs', value: summary?.open_jobs ?? '--', to: '/admin/jobs?status=open' },
    { title: 'Tong applications', value: summary?.total_applications ?? '--', to: '/admin/companies' },
  ]

  return (
    <AdminLayout title="Dashboard" subtitle="Tong quan he thong admin tu GET /admin/dashboard/summary.">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Link key={card.title} to={card.to} className="block rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-400">{card.title}</p>
            <p className="mt-4 text-5xl font-extrabold tracking-tight text-slate-900">{card.value}</p>
          </Link>
        ))}
      </section>
    </AdminLayout>
  )
}

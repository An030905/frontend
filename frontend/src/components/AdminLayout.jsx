import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { adminLogout, getAdminMe } from '../api/adminService.js'

export default function AdminLayout({ title, subtitle, children }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [adminMe, setAdminMe] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const navItems = [
    { key: 'dashboard', label: 'Dashboard', to: '/admin/dashboard', icon: 'dashboard' },
    { key: 'users', label: 'Users', to: '/admin/users', icon: 'group' },
    { key: 'companies', label: 'Companies', to: '/admin/companies', icon: 'apartment' },
    { key: 'jobs', label: 'Jobs', to: '/admin/jobs', icon: 'work' },
    { key: 'user-dashboard', label: 'Ve nguoi dung', to: '/dashboard', icon: 'person' },
    { key: 'employer-dashboard', label: 'Ve nha tuyen dung', to: '/employer-dashboard', icon: 'business_center' },
  ]

  useEffect(() => {
    let mounted = true

    getAdminMe()
      .then((profile) => {
        if (mounted) {
          setAdminMe(profile)
          setAuthLoading(false)
        }
      })
      .catch(() => {
        if (mounted) {
          setAuthLoading(false)
          navigate('/admin/login', { replace: true })
        }
      })

    return () => {
      mounted = false
    }
  }, [navigate])

  const handleLogout = async () => {
    await adminLogout()
    navigate('/admin/login', { replace: true })
  }

  const breadcrumbItems = [
    { label: 'Home', to: '/' },
    { label: 'Admin', to: '/admin/dashboard' },
    { label: title, to: pathname },
  ]

  const adminInitials = (adminMe?.fullName || 'Admin')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f3f4f6] px-6 text-sm font-semibold text-slate-500">
        Dang kiem tra phien admin...
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f3f4f6] text-slate-900">
      <aside className="fixed left-0 top-0 z-50 flex h-screen w-72 flex-col border-r border-slate-800/60 bg-[#0f172a] px-5 py-6 text-slate-100 shadow-[20px_0_60px_rgba(15,23,42,0.18)]">
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
            <span className="material-symbols-outlined text-[20px] text-slate-200">shield</span>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-slate-400">Control Center</p>
            <h2 className="text-xl font-extrabold tracking-[0.04em] text-white">ADMIN DASHBOARD</h2>
          </div>
        </div>

        <nav className="flex-1 space-y-2 overflow-y-auto pr-1 text-sm">
          {navItems.map((item) => {
            const isActive = pathname === item.to
            return (
              <Link
                key={item.key}
                className={`group relative flex items-center gap-3 overflow-hidden rounded-2xl px-4 py-3 transition-all ${
                  isActive
                    ? 'bg-slate-800 font-bold text-white shadow-lg shadow-slate-950/20'
                    : 'font-semibold text-slate-300/88 hover:bg-white/5 hover:text-white'
                }`}
                to={item.to}
              >
                <span
                  className={`absolute left-0 top-2 bottom-2 w-1 rounded-r-full transition-opacity ${
                    isActive ? 'bg-slate-200 opacity-100' : 'bg-slate-400 opacity-0 group-hover:opacity-100'
                  }`}
                />
                <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>

        <div className="mt-5 rounded-3xl border border-white/8 bg-white/[0.03] p-4">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400">Signed in</p>
          <div className="mt-3 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-200 text-sm font-extrabold text-slate-900">
              {adminInitials || 'AD'}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{adminMe?.fullName || 'System Admin'}</p>
              <p className="truncate text-xs text-slate-400">{adminMe?.email || 'admin@example.com'}</p>
            </div>
          </div>
        </div>
      </aside>

      <main className="ml-72 min-h-screen p-6 lg:p-8">
        <header className="mb-8 flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-slate-500">
              {breadcrumbItems.map((item, index) => (
                <div key={item.label} className="flex items-center gap-2">
                  {index > 0 && <span className="text-slate-300">/</span>}
                  <Link
                    to={item.to}
                    className={index === breadcrumbItems.length - 1 ? 'font-semibold text-slate-700' : 'transition hover:text-slate-700'}
                  >
                    {item.label}
                  </Link>
                </div>
              ))}
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 lg:text-[2.1rem]">{title}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{subtitle}</p>
          </div>
          <div className="flex items-center gap-3 self-start rounded-[24px] border border-slate-200 bg-white px-4 py-3 shadow-[0_1px_3px_rgba(0,0,0,0.1)]">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-sm font-extrabold text-slate-700">
              {adminInitials || 'AD'}
            </div>
            <div className="min-w-[170px]">
              <p className="text-sm font-bold text-slate-900">{adminMe?.fullName || 'System Admin'}</p>
              <p className="text-xs text-slate-500">{adminMe?.email || 'admin@example.com'}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
              aria-label="Logout"
            >
              <span className="material-symbols-outlined text-[20px]">logout</span>
            </button>
          </div>
        </header>
        {children}
      </main>
    </div>
  )
}

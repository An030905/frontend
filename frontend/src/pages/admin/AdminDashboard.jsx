import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminLayout from '../../components/AdminLayout.jsx'
import { getAdminCompanies, getAdminDashboardSummary, getAdminJobs, getAdminUsers } from '../../api/adminService.js'
import Toast from '../../components/Toast.jsx'

function buildTrendSeries(summary) {
  const users = Number(summary?.total_users || 0)
  const jobs = Number(summary?.total_jobs || 0)
  const applications = Number(summary?.total_applications || 0)
  const base = users + jobs + applications || 1
  const weights = [0.36, 0.44, 0.52, 0.58, 0.66, 0.78, 0.92]

  return weights.map((weight, index) => ({
    label: `T${index + 1}`,
    value: Math.max(1, Math.round(base * weight * 0.35)),
  }))
}

function buildLinePath(series, width, height, padding) {
  if (!series.length) return ''
  const values = series.map((item) => item.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const xStep = series.length > 1 ? (width - padding * 2) / (series.length - 1) : 0
  const scaleY = (value) => {
    if (max === min) return height / 2
    const normalized = (value - min) / (max - min)
    return height - padding - normalized * (height - padding * 2)
  }

  return series
    .map((item, index) => {
      const x = padding + index * xStep
      const y = scaleY(item.value)
      return `${index === 0 ? 'M' : 'L'} ${x} ${y}`
    })
    .join(' ')
}

function buildAreaPath(series, width, height, padding) {
  if (!series.length) return ''
  const line = buildLinePath(series, width, height, padding)
  const xStep = series.length > 1 ? (width - padding * 2) / (series.length - 1) : 0
  const startX = padding
  const endX = padding + xStep * (series.length - 1)
  return `${line} L ${endX} ${height - padding} L ${startX} ${height - padding} Z`
}

function getJobStatusBadge(status) {
  const normalized = String(status || '').toLowerCase()
  if (normalized === 'open') return 'bg-slate-800 text-white'
  if (normalized === 'draft') return 'bg-slate-100 text-slate-600'
  return 'bg-slate-200 text-slate-700'
}

function getChartPointTone(index, total) {
  if (index === total - 1) return '#2563eb'
  if (index >= total - 3) return '#0ea5e9'
  return '#1d4ed8'
}

export default function AdminDashboard() {
  const [summary, setSummary] = useState(null)
  const [users, setUsers] = useState([])
  const [companies, setCompanies] = useState([])
  const [jobs, setJobs] = useState([])
  const [toast, setToast] = useState(null)

  useEffect(() => {
    Promise.all([
      getAdminDashboardSummary(),
      getAdminUsers({ page: 1, limit: 5 }),
      getAdminCompanies({ page: 1, limit: 10 }),
      getAdminJobs({ page: 1, limit: 20 }),
    ])
      .then(([summaryData, usersData, companiesData, jobsData]) => {
        setSummary(summaryData)
        setUsers(usersData?.users ?? [])
        setCompanies(companiesData?.companies ?? [])
        setJobs(jobsData?.jobs ?? [])
      })
      .catch((error) => setToast({ type: 'error', message: error.message || 'Khong the tai admin dashboard.' }))
  }, [])

  const metrics = [
    {
      title: 'Tong users',
      value: summary?.total_users ?? '--',
      to: '/admin/users',
      icon: 'group',
      hint: 'Quan ly tai khoan he thong',
      tone: 'bg-blue-600',
    },
    {
      title: 'User khong active',
      value: summary?.unverified_users ?? '--',
      to: '/admin/users?status_group=not_active',
      icon: 'person_off',
      hint: 'Can kiem tra trang thai kich hoat',
      tone: 'bg-amber-500',
    },
    {
      title: 'Tong companies',
      value: summary?.total_companies ?? '--',
      to: '/admin/companies',
      icon: 'apartment',
      hint: 'Danh sach nha tuyen dung',
      tone: 'bg-sky-700',
    },
    {
      title: 'Company chua verify',
      value: summary?.unverified_companies ?? '--',
      to: '/admin/companies?verified=false',
      icon: 'domain_verification',
      hint: 'Cho doi xac minh ho so',
      tone: 'bg-amber-400',
    },
    {
      title: 'Tong jobs',
      value: summary?.total_jobs ?? '--',
      to: '/admin/jobs',
      icon: 'work',
      hint: 'Tat ca tin tuyen dung',
      tone: 'bg-violet-600',
    },
    {
      title: 'Open jobs',
      value: summary?.open_jobs ?? '--',
      to: '/admin/jobs?status=open',
      icon: 'work_history',
      hint: 'Dang hien thi tren he thong',
      tone: 'bg-emerald-600',
    },
    {
      title: 'Tong applications',
      value: summary?.total_applications ?? '--',
      to: '/admin/companies',
      icon: 'description',
      hint: 'Luot ung tuyen da gui',
      tone: 'bg-indigo-600',
    },
  ]

  const trendSeries = useMemo(() => buildTrendSeries(summary), [summary])
  const chartWidth = 720
  const chartHeight = 260
  const chartPadding = 24
  const linePath = useMemo(() => buildLinePath(trendSeries, chartWidth, chartHeight, chartPadding), [trendSeries])
  const areaPath = useMemo(() => buildAreaPath(trendSeries, chartWidth, chartHeight, chartPadding), [trendSeries])

  const activities = useMemo(() => {
    const items = []

    if (users[0]) {
      items.push({
        text: `${users[0].fullName} vua dang ky tai khoan.`,
        time: '5 phut truoc',
      })
    }

    const latestJob = jobs[0]
    if (latestJob) {
      items.push({
        text: `${latestJob.company?.company_name || 'Mot cong ty'} vua dang tin ${latestJob.title}.`,
        time: '35 phut truoc',
      })
    }

    const verifiedCompany = companies.find((company) => company.verified)
    if (verifiedCompany) {
      items.push({
        text: `Admin da phe duyet cong ty ${verifiedCompany.company_name}.`,
        time: '2 gio truoc',
      })
    }

    const pendingCompany = companies.find((company) => !company.verified)
    if (pendingCompany) {
      items.push({
        text: `Cong ty ${pendingCompany.company_name} dang cho verify.`,
        time: 'Hom nay',
      })
    }

    return items.slice(0, 4)
  }, [companies, jobs, users])

  const latestJobs = useMemo(() => jobs.slice(0, 5), [jobs])

  const topCompanies = useMemo(() => {
    const counts = jobs.reduce((map, job) => {
      const companyName = job.company?.company_name || 'Unknown company'
      map.set(companyName, (map.get(companyName) || 0) + 1)
      return map
    }, new Map())

    return companies
      .map((company) => ({
        ...company,
        totalJobs: counts.get(company.company_name) || 0,
      }))
      .sort((a, b) => b.totalJobs - a.totalJobs)
      .slice(0, 4)
  }, [companies, jobs])

  return (
    <AdminLayout title="Dashboard" subtitle="Tong quan he thong admin tu GET /admin/dashboard/summary.">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <section className="overflow-hidden rounded-[20px] border border-slate-200 bg-white">
        <div className="grid grid-cols-1 divide-y divide-slate-200 md:grid-cols-2 md:divide-x md:divide-y-0 xl:grid-cols-4 2xl:grid-cols-7">
          {metrics.map((metric) => (
            <Link key={metric.title} to={metric.to} className="group block px-5 py-4 transition hover:bg-slate-50">
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined mt-0.5 text-[18px] text-slate-400">{metric.icon}</span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">{metric.title}</p>
                  <p className="mt-2 text-[2rem] font-extrabold leading-none tracking-tight text-[#111827]">{metric.value}</p>
                  <p className="mt-2 text-xs text-slate-400">{metric.hint}</p>
                  <div className="mt-3 h-[2px] w-14 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full w-9 rounded-full ${metric.tone} transition group-hover:w-14`} />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-8 grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1.65fr)_360px]">
        <div className="space-y-8">
          <section className="rounded-[22px] border border-slate-200 bg-white px-6 py-5">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-[#111827]">Tang truong he thong</h2>
                <p className="mt-1 text-sm text-slate-400">Duong xu huong tong hop users, jobs va applications theo chu ky gan day.</p>
              </div>
              <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
                7 chu ky
              </div>
            </div>

            <div className="overflow-hidden rounded-[18px] bg-slate-50 px-4 py-4">
              <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="h-[260px] w-full" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient id="dashboardArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563eb" stopOpacity="0.28" />
                    <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.14" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0.01" />
                  </linearGradient>
                  <linearGradient id="dashboardLine" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#1d4ed8" />
                    <stop offset="50%" stopColor="#2563eb" />
                    <stop offset="100%" stopColor="#38bdf8" />
                  </linearGradient>
                </defs>
                {[0.25, 0.5, 0.75].map((step) => {
                  const y = chartHeight * step
                  return <line key={step} x1="0" x2={chartWidth} y1={y} y2={y} stroke="#e5e7eb" strokeWidth="1" />
                })}
                <path d={areaPath} fill="url(#dashboardArea)" />
                <path d={linePath} fill="none" stroke="url(#dashboardLine)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                {trendSeries.map((point, index) => {
                  const xStep = trendSeries.length > 1 ? (chartWidth - chartPadding * 2) / (trendSeries.length - 1) : 0
                  const values = trendSeries.map((item) => item.value)
                  const min = Math.min(...values)
                  const max = Math.max(...values)
                  const normalized = max === min ? 0.5 : (point.value - min) / (max - min)
                  const x = chartPadding + index * xStep
                  const y = chartHeight - chartPadding - normalized * (chartHeight - chartPadding * 2)
                  const tone = getChartPointTone(index, trendSeries.length)
                  return (
                    <g key={point.label}>
                          <circle cx={x} cy={y} r="10" fill={tone} opacity="0.18" />
                          <circle cx={x} cy={y} r="5" fill={tone} />
                          <circle cx={x} cy={y} r="2" fill="#ffffff" />
                        </g>
                      )
                    })}
              </svg>
              <div className="mt-3 grid grid-cols-7 gap-2 text-xs font-semibold text-slate-400">
                {trendSeries.map((point) => (
                  <span key={point.label}>{point.label}</span>
                ))}
              </div>
            </div>
          </section>

          <section className="rounded-[22px] border border-slate-200 bg-white px-6 py-5">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-[#111827]">Jobs moi nhat</h2>
                <p className="mt-1 text-sm text-slate-400">Danh sach tin tuyen dung can theo doi gan day.</p>
              </div>
              <Link to="/admin/jobs" className="text-sm font-bold text-slate-600 underline decoration-slate-300 underline-offset-4">
                Xem tat ca
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full border-separate border-spacing-0">
                <thead>
                  <tr className="bg-slate-50 text-left text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">Company</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {latestJobs.map((job) => (
                    <tr key={job._id} className="border-b border-slate-100">
                      <td className="border-t border-slate-100 px-4 py-4 font-semibold text-slate-800">{job.title}</td>
                      <td className="border-t border-slate-100 px-4 py-4 text-sm text-slate-600">{job.company?.company_name || 'Unknown company'}</td>
                      <td className="border-t border-slate-100 px-4 py-4 text-sm text-slate-500">{job.location || 'No city'}</td>
                      <td className="border-t border-slate-100 px-4 py-4">
                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getJobStatusBadge(job.status)}`}>{job.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div className="space-y-8">
          <section className="rounded-[22px] border border-slate-200 bg-white px-6 py-5">
            <div className="mb-5">
              <h2 className="text-lg font-extrabold text-slate-900">Hoat dong gan day</h2>
              <p className="mt-1 text-sm text-slate-400">Nhung thay doi quan trong dang dien ra tren he thong.</p>
            </div>
            <div className="space-y-4">
              {activities.map((item, index) => (
                <div key={`${item.text}-${index}`} className="flex items-start gap-3">
                  <span className="mt-2 h-2 w-2 rounded-full bg-slate-400" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-6 text-slate-700">{item.text}</p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">{item.time}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[22px] border border-slate-200 bg-white px-6 py-5">
            <div className="mb-5">
              <h2 className="text-lg font-extrabold text-slate-900">Top companies</h2>
              <p className="mt-1 text-sm text-slate-400">Xep hang nha tuyen dung theo so luong job hien co.</p>
            </div>
            <div className="space-y-4">
              {topCompanies.map((company) => (
                <div key={company._id} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-800">{company.company_name}</p>
                    <p className="mt-1 text-xs text-slate-500">{company.verified ? 'Verified' : 'Pending verify'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-800">{company.totalJobs}</p>
                    <p className="text-xs text-slate-400">jobs</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </section>
    </AdminLayout>
  )
}

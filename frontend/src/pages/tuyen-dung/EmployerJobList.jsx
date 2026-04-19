import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import DashboardSidebar from '../../components/DashboardSidebar.jsx'
import EmployerSectionTabs from '../../components/EmployerSectionTabs.jsx'
import Toast from '../../components/Toast.jsx'
import { getCompanyJobs, updateCompanyJobStatus } from '../../api/companyService.js'

const STATUS_OPTIONS = [
  { value: '', label: 'Tat ca trang thai' },
  { value: 'draft', label: 'Draft' },
  { value: 'open', label: 'Open' },
  { value: 'paused', label: 'Paused' },
  { value: 'closed', label: 'Closed' },
  { value: 'expired', label: 'Expired' },
]

function formatDate(dateString) {
  if (!dateString) return '--/--/----'
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return '--/--/----'
  return date.toLocaleDateString('vi-VN')
}

function formatSalary(salary) {
  if (!salary || typeof salary !== 'object') return 'Dang cap nhat'
  if (salary.is_negotiable) return 'Thoa thuan'
  const min = Number(salary.min)
  const max = Number(salary.max)
  const currency = salary.currency || 'USD'

  if (Number.isFinite(min) && Number.isFinite(max) && min > 0 && max > 0) {
    return `${min.toLocaleString('en-US')} - ${max.toLocaleString('en-US')} ${currency}`
  }
  if (Number.isFinite(min) && min > 0) return `Tu ${min.toLocaleString('en-US')} ${currency}`
  if (Number.isFinite(max) && max > 0) return `Den ${max.toLocaleString('en-US')} ${currency}`
  return 'Dang cap nhat'
}

function statusClass(status) {
  if (status === 'open') return 'bg-emerald-50 text-emerald-600'
  if (status === 'draft') return 'bg-amber-50 text-amber-600'
  if (status === 'paused') return 'bg-orange-50 text-orange-600'
  if (status === 'closed') return 'bg-slate-100 text-slate-600'
  if (status === 'expired') return 'bg-rose-50 text-rose-600'
  return 'bg-slate-100 text-slate-600'
}

export default function EmployerJobList() {
  const navigate = useNavigate()
  const [jobs, setJobs] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, total_pages: 1 })
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  const loadJobs = async (nextPage = pagination.page, nextLimit = pagination.limit, nextKeyword = keyword, nextStatus = status) => {
    setLoading(true)
    try {
      const data = await getCompanyJobs({
        page: nextPage,
        limit: nextLimit,
        keyword: nextKeyword || undefined,
        status: nextStatus || undefined,
      })
      setJobs(data?.items || [])
      setPagination(data?.pagination || { page: 1, limit: 10, total: 0, total_pages: 1 })
    } catch (error) {
      setToast({ type: 'error', message: error.message || 'Khong the tai danh sach jobs.' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadJobs(1, pagination.limit, keyword, status)
  }, [keyword, status])

  const handleStatusUpdate = async (jobId, nextStatus) => {
    try {
      await updateCompanyJobStatus(jobId, nextStatus)
      await loadJobs(pagination.page, pagination.limit, keyword, status)
      setToast({ type: 'success', message: 'Da cap nhat trang thai job.' })
    } catch (error) {
      setToast({ type: 'error', message: error.message || 'Khong the cap nhat trang thai job.' })
    }
  }

  const stats = useMemo(() => {
    const open = jobs.filter((job) => job.status === 'open').length
    const draft = jobs.filter((job) => job.status === 'draft').length
    const paused = jobs.filter((job) => job.status === 'paused').length
    const applicants = jobs.reduce((sum, job) => sum + Number(job.applicant_count || 0), 0)
    return [
      { title: 'Tong jobs hien thi', value: jobs.length, tone: 'bg-blue-50 text-blue-700' },
      { title: 'Open', value: open, tone: 'bg-emerald-50 text-emerald-700' },
      { title: 'Draft', value: draft, tone: 'bg-amber-50 text-amber-700' },
      { title: 'Applicants', value: applicants, tone: 'bg-violet-50 text-violet-700' },
      { title: 'Paused', value: paused, tone: 'bg-orange-50 text-orange-700' },
      { title: 'Tong employer jobs', value: pagination.total, tone: 'bg-slate-100 text-slate-700' },
    ]
  }, [jobs, pagination.total])

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-slate-900">
      <DashboardSidebar activeKey="job-list" />
      <Toast toast={toast} onClose={() => setToast(null)} />

      <main className="ml-64 min-h-screen bg-[#F9FAFB] px-6 py-8">
        <EmployerSectionTabs />

        <section className="mt-6 flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <h1 className="text-[42px] font-extrabold tracking-tight text-slate-900">Danh sach cong viec</h1>
            <p className="mt-2 text-lg text-slate-500">Danh sach job cua employer tu endpoint GET /company/jobs.</p>
          </div>

          <Link
            to="/employer-post-job"
            className="inline-flex h-12 items-center justify-center rounded-lg bg-[#2563EB] px-5 text-base font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <span className="material-symbols-outlined mr-2 text-[18px]">add_circle</span>
            Tao job moi
          </Link>
        </section>

        <section className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {stats.map((card) => (
            <article key={card.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className={`inline-flex rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] ${card.tone}`}>{card.title}</div>
              <p className="mt-4 text-4xl font-extrabold tracking-tight text-slate-900">{card.value}</p>
            </article>
          ))}
        </section>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(260px,1fr)_220px_160px]">
            <label className="relative block">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">search</span>
              <input
                type="text"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="Tim theo title, location, skill..."
                className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-12 pr-4 text-[15px] outline-none transition focus:border-blue-300 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
            </label>

            <div className="relative">
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 text-[15px] outline-none transition focus:border-blue-300 focus:bg-white focus:ring-2 focus:ring-blue-100"
              >
                {STATUS_OPTIONS.map((item) => (
                  <option key={item.value || 'all'} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
              <span className="material-symbols-outlined pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">expand_more</span>
            </div>

            <select
              value={pagination.limit}
              onChange={(event) => loadJobs(1, Number(event.target.value), keyword, status)}
              className="h-12 rounded-xl border border-slate-200 bg-slate-50 px-4 text-[15px] outline-none transition focus:border-blue-300 focus:bg-white focus:ring-2 focus:ring-blue-100"
            >
              <option value="5">5 / trang</option>
              <option value="10">10 / trang</option>
              <option value="20">20 / trang</option>
            </select>
          </div>
        </section>

        <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-0">
              <thead>
                <tr className="text-left">
                  <th className="border-b border-slate-200 px-6 py-5 text-sm font-bold uppercase tracking-[0.12em] text-slate-400">Job</th>
                  <th className="border-b border-slate-200 px-6 py-5 text-sm font-bold uppercase tracking-[0.12em] text-slate-400">Ngay tao</th>
                  <th className="border-b border-slate-200 px-6 py-5 text-sm font-bold uppercase tracking-[0.12em] text-slate-400">Het han</th>
                  <th className="border-b border-slate-200 px-6 py-5 text-sm font-bold uppercase tracking-[0.12em] text-slate-400">Applicants</th>
                  <th className="border-b border-slate-200 px-6 py-5 text-sm font-bold uppercase tracking-[0.12em] text-slate-400">Status</th>
                  <th className="border-b border-slate-200 px-6 py-5 text-right text-sm font-bold uppercase tracking-[0.12em] text-slate-400">Thao tac</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-sm text-slate-500">Dang tai jobs...</td>
                  </tr>
                ) : !jobs.length ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-sm text-slate-500">Khong co job nao phu hop bo loc.</td>
                  </tr>
                ) : (
                  jobs.map((job) => {
                    const jobId = String(job._id || job.id || '')

                    return (
                      <tr key={jobId} className="hover:bg-slate-50/70">
                        <td className="border-b border-slate-100 px-6 py-5 align-top">
                          <div>
                            <p className="text-lg font-extrabold text-slate-900">{job.title}</p>
                            <p className="mt-1 text-sm text-slate-500">{job.location} • {job.level} • {job.job_type}</p>
                            <p className="mt-2 text-sm font-semibold text-blue-700">{formatSalary(job.salary)}</p>
                          </div>
                        </td>
                        <td className="border-b border-slate-100 px-6 py-5 text-sm font-medium text-slate-700">{formatDate(job.created_at)}</td>
                        <td className="border-b border-slate-100 px-6 py-5 text-sm font-medium text-slate-700">{formatDate(job.expired_at)}</td>
                        <td className="border-b border-slate-100 px-6 py-5 text-sm font-bold text-slate-700">{job.applicant_count || 0}</td>
                        <td className="border-b border-slate-100 px-6 py-5">
                          <span className={`inline-flex rounded-full px-4 py-2 text-sm font-semibold ${statusClass(job.status)}`}>{job.status}</span>
                        </td>
                        <td className="border-b border-slate-100 px-6 py-5">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => navigate('/employer-post-job', { state: { editJobId: jobId } })}
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-amber-600"
                            >
                              <span className="material-symbols-outlined text-[20px]">edit</span>
                            </button>
                            {job.status !== 'open' ? (
                              <button
                                type="button"
                                onClick={() => handleStatusUpdate(jobId, 'open')}
                                className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700"
                              >
                                Open
                              </button>
                            ) : null}
                            {job.status === 'open' ? (
                              <button
                                type="button"
                                onClick={() => handleStatusUpdate(jobId, 'paused')}
                                className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700"
                              >
                                Pause
                              </button>
                            ) : null}
                            {job.status !== 'closed' ? (
                              <button
                                type="button"
                                onClick={() => handleStatusUpdate(jobId, 'closed')}
                                className="rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700"
                              >
                                Close
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-4 border-t border-slate-100 px-6 py-5 md:flex-row md:items-center md:justify-between">
            <p className="text-sm font-semibold uppercase tracking-[0.08em] text-slate-400">
              Trang {pagination.page}/{pagination.total_pages} • Tong {pagination.total} jobs
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => loadJobs(Math.max(1, pagination.page - 1), pagination.limit, keyword, status)}
                disabled={pagination.page <= 1}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[18px]">chevron_left</span>
              </button>
              <button
                type="button"
                onClick={() => loadJobs(Math.min(pagination.total_pages, pagination.page + 1), pagination.limit, keyword, status)}
                disabled={pagination.page >= pagination.total_pages}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[18px]">chevron_right</span>
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

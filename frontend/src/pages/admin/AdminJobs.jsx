import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import AdminLayout from '../../components/AdminLayout.jsx'
import Toast from '../../components/Toast.jsx'
import { getAdminJobDetail, getAdminJobs, updateAdminJobModerationStatus, updateAdminJobStatus } from '../../api/adminService.js'

function getModerationIndicator(job) {
  if (String(job?.moderation_status || '').toLowerCase() === 'blocked') return 'bg-rose-500'
  if (String(job?.status || '').toLowerCase() === 'open') return 'bg-emerald-500'
  return 'bg-amber-400'
}

function getStatusBadge(status) {
  const normalized = String(status || '').toLowerCase()
  if (normalized === 'open') return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
  if (normalized === 'paused' || normalized === 'draft') return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
  if (normalized === 'closed' || normalized === 'expired') return 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
  return 'bg-blue-50 text-blue-700 ring-1 ring-blue-200'
}

function getModerationBadge(status) {
  const normalized = String(status || '').toLowerCase()
  if (normalized === 'blocked') return 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
  return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
}

export default function AdminJobs() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [jobs, setJobs] = useState([])
  const [selectedJob, setSelectedJob] = useState(null)
  const [filters, setFilters] = useState(() => ({
    keyword: searchParams.get('keyword') || '',
    companyId: searchParams.get('companyId') || '',
    status: searchParams.get('status') || '',
    moderation_status: searchParams.get('moderation_status') || '',
    page: Number(searchParams.get('page') || 1),
    limit: Number(searchParams.get('limit') || 10),
  }))
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, total_pages: 1 })
  const [blockedReason, setBlockedReason] = useState('')
  const [toast, setToast] = useState(null)

  useEffect(() => {
    getAdminJobs({
      page: filters.page,
      limit: filters.limit,
      keyword: filters.keyword || undefined,
      companyId: filters.companyId || undefined,
      status: filters.status || undefined,
      moderation_status: filters.moderation_status || undefined,
    })
      .then((data) => {
        setJobs(data?.jobs ?? [])
        setPagination(data?.pagination ?? { page: 1, limit: 10, total: 0, total_pages: 1 })
      })
      .catch((error) => setToast({ type: 'error', message: error.message || 'Khong the tai jobs moderation.' }))
  }, [filters])

  useEffect(() => {
    const next = new URLSearchParams()
    if (filters.keyword) next.set('keyword', filters.keyword)
    if (filters.companyId) next.set('companyId', filters.companyId)
    if (filters.status) next.set('status', filters.status)
    if (filters.moderation_status) next.set('moderation_status', filters.moderation_status)
    if (filters.page > 1) next.set('page', String(filters.page))
    if (filters.limit !== 10) next.set('limit', String(filters.limit))
    setSearchParams(next, { replace: true })
  }, [filters, setSearchParams])

  const handleOpenDetail = async (jobId) => {
    try {
      const detail = await getAdminJobDetail(jobId)
      setSelectedJob(detail)
      setBlockedReason(detail?.blocked_reason || '')
    } catch (error) {
      setToast({ type: 'error', message: error.message || 'Khong the tai chi tiet job.' })
    }
  }

  const handleModeration = async (jobId, nextStatus) => {
    try {
      const payload = nextStatus === 'blocked' ? { moderation_status: nextStatus, blocked_reason: blockedReason } : { moderation_status: nextStatus }
      const updated = await updateAdminJobModerationStatus(jobId, payload)
      setSelectedJob(updated)
      setJobs((current) => current.map((job) => (job._id === jobId ? updated : job)))
      setToast({ type: 'success', message: 'Da cap nhat moderation status job.' })
    } catch (error) {
      setToast({ type: 'error', message: error.message || 'Khong the cap nhat moderation status.' })
    }
  }

  const handleFilterChange = (field, value) => {
    setFilters((current) => ({ ...current, [field]: value, page: 1 }))
  }

  const handlePageChange = (nextPage) => {
    setFilters((current) => ({ ...current, page: nextPage }))
  }

  const handleCloseJob = async (jobId) => {
    try {
      const updated = await updateAdminJobStatus(jobId, 'closed')
      setSelectedJob(updated)
      setJobs((current) => current.map((job) => (job._id === jobId ? updated : job)))
      setToast({ type: 'success', message: 'Da dong job.' })
    } catch (error) {
      setToast({ type: 'error', message: error.message || 'Khong the dong job.' })
    }
  }

  return (
    <AdminLayout title="Jobs Moderation" subtitle="Quan ly moderation_status cua jobs voi giao dien uu tien toc do duyet va chan tin tuyen dung.">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <section className="mb-8 rounded-[30px] border border-white/80 bg-white/90 p-4 shadow-[0_18px_60px_rgba(15,23,42,0.08)] backdrop-blur">
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_0.8fr_0.8fr_0.7fr]">
          <label className="flex h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 transition focus-within:border-blue-300 focus-within:bg-white focus-within:shadow-sm">
            <span className="material-symbols-outlined text-[20px] text-slate-400">search</span>
            <input
              value={filters.keyword}
              onChange={(event) => handleFilterChange('keyword', event.target.value)}
              placeholder="Tim title, company..."
              className="h-full w-full bg-transparent text-sm font-medium text-slate-700 outline-none placeholder:text-slate-400"
            />
          </label>
          <label className="flex h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 transition focus-within:border-blue-300 focus-within:bg-white focus-within:shadow-sm">
            <span className="material-symbols-outlined text-[20px] text-slate-400">apartment</span>
            <input
              value={filters.companyId}
              onChange={(event) => handleFilterChange('companyId', event.target.value)}
              placeholder="Loc theo companyId"
              className="h-full w-full bg-transparent text-sm font-medium text-slate-700 outline-none placeholder:text-slate-400"
            />
          </label>
          <label className="relative">
            <select
              value={filters.status}
              onChange={(event) => handleFilterChange('status', event.target.value)}
              className="h-12 w-full appearance-none rounded-2xl border border-slate-200 bg-slate-50 px-4 pr-10 text-sm font-medium text-slate-700 outline-none transition hover:bg-white focus:border-blue-300 focus:bg-white focus:shadow-sm"
            >
              <option value="">Tat ca status</option>
              <option value="draft">Draft</option>
              <option value="open">Open</option>
              <option value="paused">Paused</option>
              <option value="closed">Closed</option>
              <option value="expired">Expired</option>
            </select>
            <span className="material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[20px] text-slate-400">expand_more</span>
          </label>
          <label className="relative">
            <select
              value={filters.moderation_status}
              onChange={(event) => handleFilterChange('moderation_status', event.target.value)}
              className="h-12 w-full appearance-none rounded-2xl border border-slate-200 bg-slate-50 px-4 pr-10 text-sm font-medium text-slate-700 outline-none transition hover:bg-white focus:border-blue-300 focus:bg-white focus:shadow-sm"
            >
              <option value="">Tat ca moderation</option>
              <option value="active">Active</option>
              <option value="blocked">Blocked</option>
            </select>
            <span className="material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[20px] text-slate-400">expand_more</span>
          </label>
          <label className="relative">
            <select
              value={filters.limit}
              onChange={(event) => handleFilterChange('limit', Number(event.target.value))}
              className="h-12 w-full appearance-none rounded-2xl border border-slate-200 bg-slate-50 px-4 pr-10 text-sm font-medium text-slate-700 outline-none transition hover:bg-white focus:border-blue-300 focus:bg-white focus:shadow-sm"
            >
              <option value="10">10 / trang</option>
              <option value="20">20 / trang</option>
              <option value="50">50 / trang</option>
            </select>
            <span className="material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[20px] text-slate-400">expand_more</span>
          </label>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-8 2xl:grid-cols-[minmax(0,1.2fr)_430px]">
        <section className="overflow-hidden rounded-[30px] border border-white/80 bg-white/95 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Danh sach job moderation</h2>
              <p className="mt-1 text-sm text-slate-500">Chon mot tin de xem chi tiet va thao tac ngay tai panel ben phai.</p>
            </div>
            <div className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
              {pagination.total} jobs
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {jobs.map((job) => {
              const isSelected = selectedJob?._id === job._id
              return (
                <button
                  key={job._id}
                  type="button"
                  onClick={() => handleOpenDetail(job._id)}
                  className={`relative flex w-full items-start gap-4 px-6 py-5 text-left transition ${
                    isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50/80'
                  }`}
                >
                  <span className={`absolute left-0 top-4 bottom-4 w-1 rounded-r-full ${getModerationIndicator(job)}`} />
                  <div className="min-w-0 flex-1 pl-2">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0">
                        <p className="truncate text-base font-extrabold text-slate-900">{job.title}</p>
                        <p className="mt-1 truncate text-sm font-medium text-slate-600">{job.company?.company_name || 'Unknown company'}</p>
                        <p className="mt-2 text-sm text-slate-400">{job.location || 'No city'} | {job.level || 'No level'} | {job.job_type || 'No type'}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getStatusBadge(job.status)}`}>{job.status || 'unknown'}</span>
                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getModerationBadge(job.moderation_status)}`}>{job.moderation_status || 'unknown'}</span>
                      </div>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>

          {!jobs.length ? <div className="px-6 py-10 text-sm text-slate-500">Khong co job phu hop bo loc.</div> : null}

          <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4 text-sm text-slate-500">
            <span>Trang {pagination.page}/{pagination.total_pages} | {pagination.total} jobs</span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => handlePageChange(pagination.page - 1)}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.total_pages}
                onClick={() => handlePageChange(pagination.page + 1)}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </section>

        <aside className="rounded-[30px] border border-white/80 bg-white/95 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          {selectedJob ? (
            <>
              <div className="border-b border-slate-100 pb-5">
                <h2 className="text-[1.9rem] font-extrabold tracking-tight text-slate-950">{selectedJob.title}</h2>
                <p className="mt-2 text-sm font-medium text-slate-600">{selectedJob.company?.company_name || 'Unknown company'}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 ring-1 ring-slate-200">
                    {selectedJob.location || 'No city'}
                  </span>
                  <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getStatusBadge(selectedJob.status)}`}>
                    {selectedJob.status || 'unknown'}
                  </span>
                  <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getModerationBadge(selectedJob.moderation_status)}`}>
                    {selectedJob.moderation_status || 'unknown'}
                  </span>
                </div>
              </div>

              <div className="mt-6">
                <label className="mb-3 block text-sm font-bold text-slate-700">Ly do/Ghi chu dieu hanh</label>
                <textarea
                  value={blockedReason}
                  onChange={(event) => setBlockedReason(event.target.value)}
                  rows="5"
                  placeholder="Nhap ly do block, unblock hoac ghi chu noi bo..."
                  className="w-full rounded-[22px] border border-slate-200 bg-slate-50 px-4 py-3 text-[15px] text-slate-700 outline-none transition focus:border-blue-300 focus:bg-white focus:shadow-sm"
                />
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleModeration(selectedJob._id, 'active')}
                  className="inline-flex h-11 items-center justify-center rounded-2xl bg-blue-600 text-sm font-bold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700"
                >
                  Unblock
                </button>
                <button
                  type="button"
                  onClick={() => handleModeration(selectedJob._id, 'blocked')}
                  className="inline-flex h-11 items-center justify-center rounded-2xl bg-rose-600 text-sm font-bold text-white shadow-md shadow-rose-200 transition hover:bg-rose-700"
                >
                  Block
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleCloseJob(selectedJob._id)}
                className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-2xl border border-slate-300 bg-white text-sm font-bold text-slate-700 transition hover:bg-slate-50"
              >
                Close Job
              </button>
            </>
          ) : (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                <span className="material-symbols-outlined">rule_settings</span>
              </div>
              <p className="mt-4 text-base font-bold text-slate-800">Chon mot job de moderation</p>
              <p className="mt-2 text-sm leading-6 text-slate-500">Chi tiet tin tuyen dung, trang thai moderation va cac thao tac block/unblock se hien thi tai day.</p>
            </div>
          )}
        </aside>
      </div>
    </AdminLayout>
  )
}

import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import AdminLayout from '../../components/AdminLayout.jsx'
import Toast from '../../components/Toast.jsx'
import { getAdminJobDetail, getAdminJobs, updateAdminJobModerationStatus, updateAdminJobStatus } from '../../api/adminService.js'

const initialFilters = { keyword: '', companyId: '', status: '', moderation_status: '', page: 1, limit: 10 }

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
    <AdminLayout title="Jobs Moderation" subtitle="Quan ly moderation_status cua jobs.">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <section className="mb-6 grid grid-cols-1 gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-5">
        <input
          value={filters.keyword}
          onChange={(event) => handleFilterChange('keyword', event.target.value)}
          placeholder="Tim title, company..."
          className="h-12 rounded-2xl border border-slate-200 bg-white px-4"
        />
        <input
          value={filters.companyId}
          onChange={(event) => handleFilterChange('companyId', event.target.value)}
          placeholder="Loc theo companyId"
          className="h-12 rounded-2xl border border-slate-200 bg-white px-4"
        />
        <select value={filters.status} onChange={(event) => handleFilterChange('status', event.target.value)} className="h-12 rounded-2xl border border-slate-200 bg-white px-4">
          <option value="">Tat ca status</option>
          <option value="draft">Draft</option>
          <option value="open">Open</option>
          <option value="paused">Paused</option>
          <option value="closed">Closed</option>
          <option value="expired">Expired</option>
        </select>
        <select value={filters.moderation_status} onChange={(event) => handleFilterChange('moderation_status', event.target.value)} className="h-12 rounded-2xl border border-slate-200 bg-white px-4">
          <option value="">Tat ca moderation</option>
          <option value="active">Active</option>
          <option value="blocked">Blocked</option>
        </select>
        <select value={filters.limit} onChange={(event) => handleFilterChange('limit', Number(event.target.value))} className="h-12 rounded-2xl border border-slate-200 bg-white px-4">
          <option value="10">10 / trang</option>
          <option value="20">20 / trang</option>
          <option value="50">50 / trang</option>
        </select>
      </section>
      <div className="grid grid-cols-1 gap-6 2xl:grid-cols-[minmax(0,1.15fr)_420px]">
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          {jobs.map((job) => (
            <article key={job._id} className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <p className="font-bold text-slate-900">{job.title}</p>
                <p className="mt-1 text-sm text-slate-500">{job.company?.company_name || 'Unknown company'}</p>
              </div>
              <button type="button" onClick={() => handleOpenDetail(job._id)} className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold text-slate-700">Xem</button>
            </article>
          ))}
          {!jobs.length ? <div className="px-6 py-8 text-sm text-slate-500">Khong co job phu hop bo loc.</div> : null}
          <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4 text-sm text-slate-500">
            <span>Trang {pagination.page}/{pagination.total_pages} • {pagination.total} jobs</span>
            <div className="flex gap-2">
              <button type="button" disabled={pagination.page <= 1} onClick={() => handlePageChange(pagination.page - 1)} className="rounded-xl border border-slate-200 px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50">Prev</button>
              <button type="button" disabled={pagination.page >= pagination.total_pages} onClick={() => handlePageChange(pagination.page + 1)} className="rounded-xl border border-slate-200 px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50">Next</button>
            </div>
          </div>
        </section>
        <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          {selectedJob ? (
            <>
              <h2 className="text-2xl font-extrabold text-slate-900">{selectedJob.title}</h2>
              <p className="mt-2 text-sm text-slate-500">{selectedJob.company?.company_name}</p>
              <p className="mt-1 text-sm text-slate-500">{selectedJob.location} • {selectedJob.status} • {selectedJob.moderation_status}</p>
              <textarea value={blockedReason} onChange={(event) => setBlockedReason(event.target.value)} rows="4" className="mt-4 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-[15px]" />
              <div className="mt-6 flex gap-3">
                <button type="button" onClick={() => handleModeration(selectedJob._id, 'active')} className="inline-flex h-11 flex-1 items-center justify-center rounded-2xl bg-emerald-600 text-sm font-bold text-white">Unblock</button>
                <button type="button" onClick={() => handleModeration(selectedJob._id, 'blocked')} className="inline-flex h-11 flex-1 items-center justify-center rounded-2xl bg-rose-600 text-sm font-bold text-white">Block</button>
              </div>
              <button type="button" onClick={() => handleCloseJob(selectedJob._id)} className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-2xl border border-slate-300 bg-white text-sm font-bold text-slate-700">
                Close Job
              </button>
            </>
          ) : (
            <div className="text-sm text-slate-500">Chon mot job de xem chi tiet moderation.</div>
          )}
        </aside>
      </div>
    </AdminLayout>
  )
}

import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import AdminLayout from '../../components/AdminLayout.jsx'
import Toast from '../../components/Toast.jsx'
import {
  getAdminCompanies,
  getAdminCompanyApplications,
  getAdminCompanyDetail,
  getAdminCompanyJobs,
  updateAdminCompanyStatus,
} from '../../api/adminService.js'

const initialJobsFilters = { keyword: '', status: '', page: 1, limit: 5 }
const initialApplicationsFilters = { status: '', jobId: '', candidateId: '', page: 1, limit: 5 }

function getCompanyInitials(name) {
  return String(name || 'C')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

function getStatusBadge(status) {
  const normalized = String(status || '').toLowerCase()
  if (normalized === 'open') return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
  if (normalized === 'paused') return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
  if (normalized === 'closed' || normalized === 'expired') return 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
  return 'bg-blue-50 text-blue-700 ring-1 ring-blue-200'
}

function getApplicationBadge(status) {
  const normalized = String(status || '').toLowerCase()
  if (normalized === 'submitted') return 'bg-sky-50 text-sky-700 ring-1 ring-sky-200'
  if (normalized === 'reviewing' || normalized === 'shortlisted' || normalized === 'interviewing') return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
  if (normalized === 'hired') return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
  if (normalized === 'rejected' || normalized === 'withdrawn') return 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
  return 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
}

export default function AdminCompanies() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [companies, setCompanies] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, total_pages: 1 })
  const [selectedCompany, setSelectedCompany] = useState(null)
  const [companyJobs, setCompanyJobs] = useState([])
  const [companyApplications, setCompanyApplications] = useState([])
  const [jobsPagination, setJobsPagination] = useState({ page: 1, limit: 5, total: 0, total_pages: 1 })
  const [applicationsPagination, setApplicationsPagination] = useState({ page: 1, limit: 5, total: 0, total_pages: 1 })
  const [filters, setFilters] = useState(() => ({
    keyword: searchParams.get('keyword') || '',
    verified: searchParams.get('verified') || '',
    page: Number(searchParams.get('page') || 1),
    limit: Number(searchParams.get('limit') || 10),
  }))
  const [jobsFilters, setJobsFilters] = useState(initialJobsFilters)
  const [applicationsFilters, setApplicationsFilters] = useState(initialApplicationsFilters)
  const [activeTab, setActiveTab] = useState('overview')
  const [toast, setToast] = useState(null)

  useEffect(() => {
    getAdminCompanies({
      page: filters.page,
      limit: filters.limit,
      keyword: filters.keyword || undefined,
      verified: filters.verified || undefined,
    })
      .then((data) => {
        setCompanies(data?.companies ?? [])
        setPagination(data?.pagination ?? { page: 1, limit: 10, total: 0, total_pages: 1 })
      })
      .catch((error) => setToast({ type: 'error', message: error.message || 'Khong the tai companies.' }))
  }, [filters])

  useEffect(() => {
    const next = new URLSearchParams()
    if (filters.keyword) next.set('keyword', filters.keyword)
    if (filters.verified) next.set('verified', filters.verified)
    if (filters.page > 1) next.set('page', String(filters.page))
    if (filters.limit !== 10) next.set('limit', String(filters.limit))
    setSearchParams(next, { replace: true })
  }, [filters, setSearchParams])

  useEffect(() => {
    if (!selectedCompany?._id) return

    Promise.all([
      getAdminCompanyJobs(selectedCompany._id, {
        page: jobsFilters.page,
        limit: jobsFilters.limit,
        status: jobsFilters.status || undefined,
        keyword: jobsFilters.keyword || undefined,
      }),
      getAdminCompanyApplications(selectedCompany._id, {
        page: applicationsFilters.page,
        limit: applicationsFilters.limit,
        status: applicationsFilters.status || undefined,
        jobId: applicationsFilters.jobId || undefined,
        candidateId: applicationsFilters.candidateId || undefined,
      }),
    ])
      .then(([jobsData, applicationsData]) => {
        setCompanyJobs(jobsData?.jobs ?? [])
        setJobsPagination(jobsData?.pagination ?? { page: 1, limit: 5, total: 0, total_pages: 1 })
        setCompanyApplications(applicationsData?.applications ?? [])
        setApplicationsPagination(applicationsData?.pagination ?? { page: 1, limit: 5, total: 0, total_pages: 1 })
      })
      .catch((error) => setToast({ type: 'error', message: error.message || 'Khong the tai du lieu company.' }))
  }, [selectedCompany?._id, jobsFilters, applicationsFilters])

  const handleOpenDetail = async (companyId) => {
    try {
      const detail = await getAdminCompanyDetail(companyId)
      setSelectedCompany(detail)
      setJobsFilters(initialJobsFilters)
      setApplicationsFilters(initialApplicationsFilters)
      setActiveTab('overview')
    } catch (error) {
      setToast({ type: 'error', message: error.message || 'Khong the tai chi tiet company.' })
    }
  }

  const handleVerifyChange = async (companyId, nextVerified) => {
    try {
      const updated = await updateAdminCompanyStatus(companyId, nextVerified)
      setCompanies((current) => current.map((c) => (c._id === companyId ? { ...c, verified: nextVerified } : c)))
      setSelectedCompany(updated)
      setToast({ type: 'success', message: 'Da cap nhat verified company.' })
    } catch (error) {
      setToast({ type: 'error', message: error.message || 'Khong the cap nhat company.' })
    }
  }

  const handleFilterChange = (field, value) => {
    setFilters((current) => ({ ...current, [field]: value, page: 1 }))
  }

  const handleCompanyPageChange = (nextPage) => {
    setFilters((current) => ({ ...current, page: nextPage }))
  }

  const handleJobsFilterChange = (field, value) => {
    setJobsFilters((current) => ({ ...current, [field]: value, page: 1 }))
  }

  const handleApplicationsFilterChange = (field, value) => {
    setApplicationsFilters((current) => ({ ...current, [field]: value, page: 1 }))
  }

  const tabs = [
    { key: 'overview', label: 'Thong tin chung' },
    { key: 'jobs', label: `Jobs (${jobsPagination.total})` },
    { key: 'applications', label: `Applications (${applicationsPagination.total})` },
  ]

  return (
    <AdminLayout title="Companies" subtitle="Quan ly company voi danh sach gon hon va khu vuc chi tiet theo tab de de theo doi jobs va applications.">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <section className="mb-8 rounded-[30px] border border-white/80 bg-white/90 p-4 shadow-[0_18px_60px_rgba(15,23,42,0.08)] backdrop-blur">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.6fr)_0.8fr_0.7fr]">
          <label className="flex h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 transition focus-within:border-blue-300 focus-within:bg-white focus-within:shadow-sm">
            <span className="material-symbols-outlined text-[20px] text-slate-400">search</span>
            <input
              value={filters.keyword}
              onChange={(event) => handleFilterChange('keyword', event.target.value)}
              placeholder="Tim company..."
              className="h-full w-full bg-transparent text-sm font-medium text-slate-700 outline-none placeholder:text-slate-400"
            />
          </label>
          <label className="relative">
            <select
              value={filters.verified}
              onChange={(event) => handleFilterChange('verified', event.target.value)}
              className="h-12 w-full appearance-none rounded-2xl border border-slate-200 bg-slate-50 px-4 pr-10 text-sm font-medium text-slate-700 outline-none transition hover:bg-white focus:border-blue-300 focus:bg-white focus:shadow-sm"
            >
              <option value="">Tat ca verify</option>
              <option value="true">Verified</option>
              <option value="false">Unverified</option>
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

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[340px_minmax(0,1fr)]">
        <section className="overflow-hidden rounded-[30px] border border-white/80 bg-white/95 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Danh sach cong ty</h2>
              <p className="mt-1 text-sm text-slate-500">Chon mot company de mo workspace chi tiet ben phai.</p>
            </div>
            <div className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
              {pagination.total}
            </div>
          </div>

          <div className="max-h-[calc(100vh-260px)] overflow-y-auto p-3">
            {companies.map((company) => {
              const isSelected = selectedCompany?._id === company._id
              return (
                <button
                  key={company._id}
                  type="button"
                  onClick={() => handleOpenDetail(company._id)}
                  className={`mb-3 flex w-full items-start gap-3 rounded-3xl border px-4 py-4 text-left transition ${
                    isSelected
                      ? 'border-blue-200 bg-blue-50/80 shadow-[0_16px_35px_rgba(59,130,246,0.12)]'
                      : 'border-transparent bg-white hover:border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-sky-100 text-sm font-extrabold text-blue-700">
                    {getCompanyInitials(company.company_name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-bold text-slate-900">{company.company_name}</p>
                      {company.verified ? <span className="material-symbols-outlined text-[18px] text-emerald-500">verified</span> : null}
                    </div>
                    <p className="mt-1 truncate text-sm text-slate-500">{company.website || 'No website'}</p>
                    <p className="mt-2 inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500 ring-1 ring-slate-200">
                      {company.verified ? 'Verified' : 'Pending verify'}
                    </p>
                  </div>
                </button>
              )
            })}
            {!companies.length ? <div className="rounded-3xl border border-dashed border-slate-200 px-4 py-6 text-sm text-slate-500">Khong co company phu hop bo loc.</div> : null}
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 text-sm text-slate-500">
            <span>Trang {pagination.page}/{pagination.total_pages}</span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => handleCompanyPageChange(pagination.page - 1)}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.total_pages}
                onClick={() => handleCompanyPageChange(pagination.page + 1)}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-[30px] border border-white/80 bg-white/95 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          {selectedCompany ? (
            <div className="flex h-full flex-col">
              <div className="border-b border-slate-100 px-6 py-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-gradient-to-br from-blue-100 to-sky-100 text-lg font-extrabold text-blue-700">
                      {getCompanyInitials(selectedCompany.company_name)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="truncate text-2xl font-extrabold tracking-tight text-slate-900">{selectedCompany.company_name}</h2>
                        {selectedCompany.verified ? <span className="material-symbols-outlined text-[20px] text-emerald-500">verified</span> : null}
                      </div>
                      <p className="mt-1 truncate text-sm text-slate-500">{selectedCompany.website || 'No website'}</p>
                      <p className="mt-1 text-sm text-slate-500">{selectedCompany.address || 'No address'}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleVerifyChange(selectedCompany._id, !selectedCompany.verified)}
                    className={`inline-flex h-11 items-center justify-center rounded-2xl px-4 text-sm font-bold transition ${
                      selectedCompany.verified
                        ? 'border border-blue-200 bg-white text-blue-700 hover:bg-blue-50'
                        : 'bg-blue-600 text-white shadow-md shadow-blue-200 hover:bg-blue-700'
                    }`}
                  >
                    {selectedCompany.verified ? 'Unverify' : 'Verify'}
                  </button>
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  {tabs.map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveTab(tab.key)}
                      className={`rounded-2xl px-4 py-2 text-sm font-bold transition ${
                        activeTab === tab.key ? 'bg-blue-600 text-white shadow-md shadow-blue-200' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="min-h-[520px] flex-1 overflow-y-auto px-6 py-6">
                {activeTab === 'overview' ? (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                      <article className="rounded-3xl bg-slate-50 p-5">
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">Verify</p>
                        <p className="mt-3 text-lg font-extrabold text-slate-900">{selectedCompany.verified ? 'Verified' : 'Chua verify'}</p>
                      </article>
                      <article className="rounded-3xl bg-slate-50 p-5">
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">Jobs</p>
                        <p className="mt-3 text-lg font-extrabold text-slate-900">{jobsPagination.total}</p>
                      </article>
                      <article className="rounded-3xl bg-slate-50 p-5">
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">Applications</p>
                        <p className="mt-3 text-lg font-extrabold text-slate-900">{applicationsPagination.total}</p>
                      </article>
                    </div>

                    <article className="rounded-[28px] bg-slate-50 p-5">
                      <p className="text-sm font-bold uppercase tracking-[0.18em] text-slate-400">Mo ta cong ty</p>
                      <p className="mt-4 text-sm leading-7 text-slate-600">{selectedCompany.description || 'Chua co mo ta company.'}</p>
                    </article>

                    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                      <article className="rounded-[28px] border border-slate-100 bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
                        <div className="mb-4 flex items-center justify-between">
                          <h3 className="text-lg font-extrabold text-slate-900">Jobs noi bat</h3>
                          <button type="button" onClick={() => setActiveTab('jobs')} className="text-sm font-bold text-blue-600">
                            Xem tat ca
                          </button>
                        </div>
                        <div className="space-y-3">
                          {companyJobs.slice(0, 3).map((job) => (
                            <article key={job._id} className="rounded-2xl bg-slate-50 px-4 py-4">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <p className="font-bold text-slate-900">{job.title}</p>
                                  <p className="mt-1 text-sm text-slate-500">{job.location} | {job.level}</p>
                                </div>
                                <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getStatusBadge(job.status)}`}>{job.status}</span>
                              </div>
                            </article>
                          ))}
                          {!companyJobs.length ? <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-500">Khong co job nao cho company nay.</div> : null}
                        </div>
                      </article>

                      <article className="rounded-[28px] border border-slate-100 bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
                        <div className="mb-4 flex items-center justify-between">
                          <h3 className="text-lg font-extrabold text-slate-900">Applications moi</h3>
                          <button type="button" onClick={() => setActiveTab('applications')} className="text-sm font-bold text-blue-600">
                            Xem tat ca
                          </button>
                        </div>
                        <div className="space-y-3">
                          {companyApplications.slice(0, 3).map((application) => (
                            <article key={application._id} className="rounded-2xl bg-slate-50 px-4 py-4">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <p className="font-bold text-slate-900">{application.user?.fullName || application.user_id}</p>
                                  <p className="mt-1 text-sm text-slate-500">{application.job?.title || application.job_id}</p>
                                </div>
                                <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getApplicationBadge(application.status)}`}>{application.status}</span>
                              </div>
                            </article>
                          ))}
                          {!companyApplications.length ? <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-500">Khong co application nao cho company nay.</div> : null}
                        </div>
                      </article>
                    </div>
                  </div>
                ) : null}

                {activeTab === 'jobs' ? (
                  <div>
                    <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-2">
                      <label className="flex h-11 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4">
                        <span className="material-symbols-outlined text-[20px] text-slate-400">search</span>
                        <input
                          value={jobsFilters.keyword}
                          onChange={(event) => handleJobsFilterChange('keyword', event.target.value)}
                          placeholder="Tim job cua company"
                          className="h-full w-full bg-transparent text-sm font-medium text-slate-700 outline-none"
                        />
                      </label>
                      <label className="relative">
                        <select
                          value={jobsFilters.status}
                          onChange={(event) => handleJobsFilterChange('status', event.target.value)}
                          className="h-11 w-full appearance-none rounded-2xl border border-slate-200 bg-slate-50 px-4 pr-10 text-sm font-medium text-slate-700 outline-none"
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
                    </div>

                    <div className="space-y-4">
                      {companyJobs.map((job) => (
                        <article key={job._id} className="rounded-[28px] border border-slate-100 bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                              <p className="text-lg font-extrabold text-slate-900">{job.title}</p>
                              <p className="mt-1 text-sm text-slate-500">{job.location} | {job.level} | {job.job_type}</p>
                            </div>
                            <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getStatusBadge(job.status)}`}>{job.status}</span>
                          </div>
                        </article>
                      ))}
                      {!companyJobs.length ? <div className="rounded-[28px] border border-dashed border-slate-200 px-5 py-8 text-sm text-slate-500">Khong co job nao cho company nay.</div> : null}
                    </div>

                    <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
                      <span>Trang {jobsPagination.page}/{jobsPagination.total_pages}</span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={jobsPagination.page <= 1}
                          onClick={() => setJobsFilters((current) => ({ ...current, page: current.page - 1 }))}
                          className="rounded-2xl border border-slate-200 bg-white px-4 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Prev
                        </button>
                        <button
                          type="button"
                          disabled={jobsPagination.page >= jobsPagination.total_pages}
                          onClick={() => setJobsFilters((current) => ({ ...current, page: current.page + 1 }))}
                          className="rounded-2xl border border-slate-200 bg-white px-4 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  </div>
                ) : null}

                {activeTab === 'applications' ? (
                  <div>
                    <div className="mb-5 grid grid-cols-1 gap-3 lg:grid-cols-3">
                      <label className="relative">
                        <select
                          value={applicationsFilters.status}
                          onChange={(event) => handleApplicationsFilterChange('status', event.target.value)}
                          className="h-11 w-full appearance-none rounded-2xl border border-slate-200 bg-slate-50 px-4 pr-10 text-sm font-medium text-slate-700 outline-none"
                        >
                          <option value="">Tat ca status</option>
                          <option value="submitted">Submitted</option>
                          <option value="reviewing">Reviewing</option>
                          <option value="shortlisted">Shortlisted</option>
                          <option value="interviewing">Interviewing</option>
                          <option value="rejected">Rejected</option>
                          <option value="hired">Hired</option>
                          <option value="withdrawn">Withdrawn</option>
                        </select>
                        <span className="material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[20px] text-slate-400">expand_more</span>
                      </label>
                      <input
                        value={applicationsFilters.jobId}
                        onChange={(event) => handleApplicationsFilterChange('jobId', event.target.value)}
                        placeholder="Loc theo jobId"
                        className="h-11 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-700 outline-none"
                      />
                      <input
                        value={applicationsFilters.candidateId}
                        onChange={(event) => handleApplicationsFilterChange('candidateId', event.target.value)}
                        placeholder="Loc theo candidateId"
                        className="h-11 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-700 outline-none"
                      />
                    </div>

                    <div className="space-y-4">
                      {companyApplications.map((application) => (
                        <article key={application._id} className="rounded-[28px] border border-slate-100 bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                              <p className="text-lg font-extrabold text-slate-900">{application.user?.fullName || application.user_id}</p>
                              <p className="mt-1 text-sm text-slate-500">{application.job?.title || application.job_id}</p>
                            </div>
                            <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getApplicationBadge(application.status)}`}>{application.status}</span>
                          </div>
                        </article>
                      ))}
                      {!companyApplications.length ? <div className="rounded-[28px] border border-dashed border-slate-200 px-5 py-8 text-sm text-slate-500">Khong co application nao cho company nay.</div> : null}
                    </div>

                    <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
                      <span>Trang {applicationsPagination.page}/{applicationsPagination.total_pages}</span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={applicationsPagination.page <= 1}
                          onClick={() => setApplicationsFilters((current) => ({ ...current, page: current.page - 1 }))}
                          className="rounded-2xl border border-slate-200 bg-white px-4 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Prev
                        </button>
                        <button
                          type="button"
                          disabled={applicationsPagination.page >= applicationsPagination.total_pages}
                          onClick={() => setApplicationsFilters((current) => ({ ...current, page: current.page + 1 }))}
                          className="rounded-2xl border border-slate-200 bg-white px-4 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="flex min-h-[620px] flex-col items-center justify-center px-6 text-center">
              <div className="flex h-24 w-24 items-center justify-center rounded-[32px] bg-gradient-to-br from-blue-100 to-sky-100 text-blue-600">
                <span className="material-symbols-outlined text-[40px]">apartment</span>
              </div>
              <h2 className="mt-6 text-2xl font-extrabold text-slate-900">Vui long chon mot cong ty de xem chi tiet</h2>
              <p className="mt-3 max-w-md text-sm leading-7 text-slate-500">Thong tin chung, danh sach jobs va applications se hien thi trong workspace nay sau khi ban chon mot company o cot ben trai.</p>
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  )
}

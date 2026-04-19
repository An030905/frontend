import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import AdminLayout from '../../components/AdminLayout.jsx'
import Toast from '../../components/Toast.jsx'
import { getAdminCompanies, getAdminCompanyApplications, getAdminCompanyDetail, getAdminCompanyJobs, updateAdminCompanyStatus } from '../../api/adminService.js'

const initialCompanyFilters = { keyword: '', verified: '', page: 1, limit: 10 }
const initialJobsFilters = { keyword: '', status: '', page: 1, limit: 5 }
const initialApplicationsFilters = { status: '', jobId: '', candidateId: '', page: 1, limit: 5 }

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

  return (
    <AdminLayout title="Companies" subtitle="Quan ly company.">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <section className="mb-6 grid grid-cols-1 gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-3">
        <input
          value={filters.keyword}
          onChange={(event) => handleFilterChange('keyword', event.target.value)}
          placeholder="Tim company..."
          className="h-12 rounded-2xl border border-slate-200 bg-white px-4"
        />
        <select value={filters.verified} onChange={(event) => handleFilterChange('verified', event.target.value)} className="h-12 rounded-2xl border border-slate-200 bg-white px-4">
          <option value="">Tat ca verify</option>
          <option value="true">Verified</option>
          <option value="false">Unverified</option>
        </select>
        <select value={filters.limit} onChange={(event) => handleFilterChange('limit', Number(event.target.value))} className="h-12 rounded-2xl border border-slate-200 bg-white px-4">
          <option value="10">10 / trang</option>
          <option value="20">20 / trang</option>
          <option value="50">50 / trang</option>
        </select>
      </section>
      <div className="grid grid-cols-1 gap-6 2xl:grid-cols-[minmax(0,1.15fr)_420px]">
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          {companies.map((company) => (
            <article key={company._id} className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <p className="font-bold text-slate-900">{company.company_name}</p>
                <p className="mt-1 text-sm text-slate-500">{company.website || 'No website'}</p>
              </div>
              <button type="button" onClick={() => handleOpenDetail(company._id)} className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold text-slate-700">Xem</button>
            </article>
          ))}
          {!companies.length ? <div className="px-6 py-8 text-sm text-slate-500">Khong co company phu hop bo loc.</div> : null}
          <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4 text-sm text-slate-500">
            <span>Trang {pagination.page}/{pagination.total_pages} • {pagination.total} company</span>
            <div className="flex gap-2">
              <button type="button" disabled={pagination.page <= 1} onClick={() => handleCompanyPageChange(pagination.page - 1)} className="rounded-xl border border-slate-200 px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50">Prev</button>
              <button type="button" disabled={pagination.page >= pagination.total_pages} onClick={() => handleCompanyPageChange(pagination.page + 1)} className="rounded-xl border border-slate-200 px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50">Next</button>
            </div>
          </div>
        </section>
        <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          {selectedCompany ? (
            <>
              <h2 className="text-2xl font-extrabold text-slate-900">{selectedCompany.company_name}</h2>
              <p className="mt-2 text-sm text-slate-500">{selectedCompany.website || 'No website'}</p>
              <p className="mt-2 text-sm text-slate-500">{selectedCompany.address || 'No address'}</p>
              <p className="mt-3 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">{selectedCompany.description || 'Chua co mo ta company.'}</p>
              <button type="button" onClick={() => handleVerifyChange(selectedCompany._id, !selectedCompany.verified)} className="mt-4 rounded-2xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">
                {selectedCompany.verified ? 'Unverify' : 'Verify'}
              </button>
              <section className="mt-6">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-lg font-extrabold text-slate-900">Jobs Cua Company</h3>
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">{jobsPagination.total} jobs</span>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <input
                    value={jobsFilters.keyword}
                    onChange={(event) => handleJobsFilterChange('keyword', event.target.value)}
                    placeholder="Tim job cua company"
                    className="h-11 rounded-2xl border border-slate-200 bg-white px-4"
                  />
                  <select value={jobsFilters.status} onChange={(event) => handleJobsFilterChange('status', event.target.value)} className="h-11 rounded-2xl border border-slate-200 bg-white px-4">
                    <option value="">Tat ca status</option>
                    <option value="draft">Draft</option>
                    <option value="open">Open</option>
                    <option value="paused">Paused</option>
                    <option value="closed">Closed</option>
                    <option value="expired">Expired</option>
                  </select>
                </div>
                <div className="mt-4 space-y-3">
                  {companyJobs.map((job) => (
                    <article key={job._id} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                      <p className="font-bold text-slate-900">{job.title}</p>
                      <p className="mt-1 text-sm text-slate-500">{job.location} • {job.level} • {job.status}</p>
                    </article>
                  ))}
                  {!companyJobs.length ? <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-500">Khong co job nao cho company nay.</div> : null}
                </div>
                <div className="mt-3 flex items-center justify-between text-sm text-slate-500">
                  <span>Trang {jobsPagination.page}/{jobsPagination.total_pages}</span>
                  <div className="flex gap-2">
                    <button type="button" disabled={jobsPagination.page <= 1} onClick={() => setJobsFilters((current) => ({ ...current, page: current.page - 1 }))} className="rounded-xl border border-slate-200 px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50">Prev</button>
                    <button type="button" disabled={jobsPagination.page >= jobsPagination.total_pages} onClick={() => setJobsFilters((current) => ({ ...current, page: current.page + 1 }))} className="rounded-xl border border-slate-200 px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50">Next</button>
                  </div>
                </div>
              </section>
              <section className="mt-6">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-lg font-extrabold text-slate-900">Applications</h3>
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">{applicationsPagination.total} applications</span>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  <select value={applicationsFilters.status} onChange={(event) => handleApplicationsFilterChange('status', event.target.value)} className="h-11 rounded-2xl border border-slate-200 bg-white px-4">
                    <option value="">Tat ca status</option>
                    <option value="submitted">Submitted</option>
                    <option value="reviewing">Reviewing</option>
                    <option value="shortlisted">Shortlisted</option>
                    <option value="interviewing">Interviewing</option>
                    <option value="rejected">Rejected</option>
                    <option value="hired">Hired</option>
                    <option value="withdrawn">Withdrawn</option>
                  </select>
                  <input
                    value={applicationsFilters.jobId}
                    onChange={(event) => handleApplicationsFilterChange('jobId', event.target.value)}
                    placeholder="Loc theo jobId"
                    className="h-11 rounded-2xl border border-slate-200 bg-white px-4"
                  />
                  <input
                    value={applicationsFilters.candidateId}
                    onChange={(event) => handleApplicationsFilterChange('candidateId', event.target.value)}
                    placeholder="Loc theo candidateId"
                    className="h-11 rounded-2xl border border-slate-200 bg-white px-4"
                  />
                </div>
                <div className="mt-4 space-y-3">
                  {companyApplications.map((application) => (
                    <article key={application._id} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                      <p className="font-bold text-slate-900">{application.user?.fullName || application.user_id}</p>
                      <p className="mt-1 text-sm text-slate-500">{application.job?.title || application.job_id}</p>
                      <p className="mt-1 text-sm text-slate-500">Status: {application.status}</p>
                    </article>
                  ))}
                  {!companyApplications.length ? <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-500">Khong co application nao cho company nay.</div> : null}
                </div>
                <div className="mt-3 flex items-center justify-between text-sm text-slate-500">
                  <span>Trang {applicationsPagination.page}/{applicationsPagination.total_pages}</span>
                  <div className="flex gap-2">
                    <button type="button" disabled={applicationsPagination.page <= 1} onClick={() => setApplicationsFilters((current) => ({ ...current, page: current.page - 1 }))} className="rounded-xl border border-slate-200 px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50">Prev</button>
                    <button type="button" disabled={applicationsPagination.page >= applicationsPagination.total_pages} onClick={() => setApplicationsFilters((current) => ({ ...current, page: current.page + 1 }))} className="rounded-xl border border-slate-200 px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50">Next</button>
                  </div>
                </div>
              </section>
            </>
          ) : (
            <div className="text-sm text-slate-500">Chon mot company de xem chi tiet.</div>
          )}
        </aside>
      </div>
    </AdminLayout>
  )
}

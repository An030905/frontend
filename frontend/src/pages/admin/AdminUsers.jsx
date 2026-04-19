import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import AdminLayout from '../../components/AdminLayout.jsx'
import Toast from '../../components/Toast.jsx'
import { getAdminUserDetail, getAdminUsers, updateAdminUserStatus } from '../../api/adminService.js'

const roleLabelMap = { 0: 'Candidate', 1: 'Employer', 2: 'Admin' }
const statusLabelMap = { 0: 'Active', 1: 'Banned', 2: 'Deleted' }
const initialFilters = { keyword: '', role: '', status: '', page: 1, limit: 10 }

export default function AdminUsers() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [users, setUsers] = useState([])
  const [selectedUser, setSelectedUser] = useState(null)
  const [filters, setFilters] = useState(() => ({
    keyword: searchParams.get('keyword') || '',
    role: searchParams.get('role') || '',
    status: searchParams.get('status') || '',
    status_group: searchParams.get('status_group') || '',
    page: Number(searchParams.get('page') || 1),
    limit: Number(searchParams.get('limit') || 10),
  }))
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, total_pages: 1 })
  const [toast, setToast] = useState(null)

  useEffect(() => {
    getAdminUsers({
      page: filters.page,
      limit: filters.limit,
      keyword: filters.keyword || undefined,
      role: filters.role || undefined,
      status: filters.status || undefined,
      status_group: filters.status_group || undefined,
    })
      .then((data) => {
        setUsers(data?.users ?? [])
        setPagination(data?.pagination ?? { page: 1, limit: 10, total: 0, total_pages: 1 })
      })
      .catch((error) => setToast({ type: 'error', message: error.message || 'Khong the tai users.' }))
  }, [filters])

  useEffect(() => {
    const next = new URLSearchParams()
    if (filters.keyword) next.set('keyword', filters.keyword)
    if (filters.role) next.set('role', filters.role)
    if (filters.status) next.set('status', filters.status)
    if (filters.status_group) next.set('status_group', filters.status_group)
    if (filters.page > 1) next.set('page', String(filters.page))
    if (filters.limit !== 10) next.set('limit', String(filters.limit))
    setSearchParams(next, { replace: true })
  }, [filters, setSearchParams])

  const handleOpenDetail = async (userId) => {
    try {
      const detail = await getAdminUserDetail(userId)
      setSelectedUser(detail)
    } catch (error) {
      setToast({ type: 'error', message: error.message || 'Khong the tai chi tiet user.' })
    }
  }

  const handleStatusChange = async (userId, nextStatus) => {
    try {
      const updated = await updateAdminUserStatus(userId, Number(nextStatus))
      setUsers((current) => current.map((u) => (u._id === userId ? { ...u, status: Number(nextStatus) } : u)))
      setSelectedUser(updated)
      setToast({ type: 'success', message: 'Da cap nhat trang thai user.' })
    } catch (error) {
      setToast({ type: 'error', message: error.message || 'Khong the cap nhat trang thai user.' })
    }
  }

  const handleFilterChange = (field, value) => {
    setFilters((current) => ({
      ...current,
      [field]: value,
      page: 1,
      ...(field === 'status' && value ? { status_group: '' } : {}),
      ...(field === 'status_group' && value ? { status: '' } : {}),
    }))
  }

  const handlePageChange = (nextPage) => {
    setFilters((current) => ({ ...current, page: nextPage }))
  }

  return (
    <AdminLayout title="Users" subtitle="Quan ly users.">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <section className="mb-6 grid grid-cols-1 gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-5">
        <input
          value={filters.keyword}
          onChange={(event) => handleFilterChange('keyword', event.target.value)}
          placeholder="Tim full name, email..."
          className="h-12 rounded-2xl border border-slate-200 bg-white px-4"
        />
        <select value={filters.role} onChange={(event) => handleFilterChange('role', event.target.value)} className="h-12 rounded-2xl border border-slate-200 bg-white px-4">
          <option value="">Tat ca role</option>
          <option value="0">Candidate</option>
          <option value="1">Employer</option>
          <option value="2">Admin</option>
        </select>
        <select value={filters.status} onChange={(event) => handleFilterChange('status', event.target.value)} className="h-12 rounded-2xl border border-slate-200 bg-white px-4">
          <option value="">Tat ca status</option>
          <option value="0">Active</option>
          <option value="1">Banned</option>
          <option value="2">Deleted</option>
        </select>
        <select value={filters.status_group} onChange={(event) => handleFilterChange('status_group', event.target.value)} className="h-12 rounded-2xl border border-slate-200 bg-white px-4">
          <option value="">Khong co nhom</option>
          <option value="not_active">Khong active</option>
        </select>
        <select value={filters.limit} onChange={(event) => handleFilterChange('limit', Number(event.target.value))} className="h-12 rounded-2xl border border-slate-200 bg-white px-4">
          <option value="10">10 / trang</option>
          <option value="20">20 / trang</option>
          <option value="50">50 / trang</option>
        </select>
      </section>
      <div className="grid grid-cols-1 gap-6 2xl:grid-cols-[minmax(0,1.2fr)_360px]">
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          {users.map((user) => (
            <article key={user._id} className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <p className="font-bold text-slate-900">{user.fullName}</p>
                <p className="mt-1 text-sm text-slate-500">{user.email}</p>
              </div>
              <button type="button" onClick={() => handleOpenDetail(user._id)} className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold text-slate-700">Xem</button>
            </article>
          ))}
          {!users.length ? <div className="px-6 py-8 text-sm text-slate-500">Khong co user phu hop bo loc.</div> : null}
          <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4 text-sm text-slate-500">
            <span>Trang {pagination.page}/{pagination.total_pages} • {pagination.total} user</span>
            <div className="flex gap-2">
              <button type="button" disabled={pagination.page <= 1} onClick={() => handlePageChange(pagination.page - 1)} className="rounded-xl border border-slate-200 px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50">Prev</button>
              <button type="button" disabled={pagination.page >= pagination.total_pages} onClick={() => handlePageChange(pagination.page + 1)} className="rounded-xl border border-slate-200 px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50">Next</button>
            </div>
          </div>
        </section>
        <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          {selectedUser ? (
            <>
              <h2 className="text-2xl font-extrabold text-slate-900">{selectedUser.fullName}</h2>
              <p className="mt-2 text-sm text-slate-500">{selectedUser.email}</p>
              <div className="mt-4 text-sm text-slate-600">
                <p>Role: {roleLabelMap[selectedUser.role] ?? selectedUser.role}</p>
                <p>Status: {statusLabelMap[selectedUser.status] ?? selectedUser.status}</p>
              </div>
              <div className="mt-6 flex gap-3">
                <button type="button" onClick={() => handleStatusChange(selectedUser._id, 0)} className="inline-flex h-11 flex-1 items-center justify-center rounded-2xl bg-emerald-600 text-sm font-bold text-white">Active</button>
                <button type="button" onClick={() => handleStatusChange(selectedUser._id, 1)} className="inline-flex h-11 flex-1 items-center justify-center rounded-2xl bg-rose-600 text-sm font-bold text-white">Ban</button>
              </div>
              <button type="button" onClick={() => handleStatusChange(selectedUser._id, 2)} className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-2xl border border-slate-300 bg-white text-sm font-bold text-slate-700">
                Delete
              </button>
            </>
          ) : (
            <div className="text-sm text-slate-500">Chon mot user de xem chi tiet.</div>
          )}
        </aside>
      </div>
    </AdminLayout>
  )
}

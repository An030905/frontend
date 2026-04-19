import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import AdminLayout from '../../components/AdminLayout.jsx'
import Toast from '../../components/Toast.jsx'
import { getAdminUserDetail, getAdminUsers, updateAdminUserStatus } from '../../api/adminService.js'

const roleLabelMap = { 0: 'Candidate', 1: 'Employer', 2: 'Admin' }
const statusLabelMap = { 0: 'Active', 1: 'Banned', 2: 'Deleted' }

function getInitials(fullName) {
  return String(fullName || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

function getAvatarTone(role) {
  if (Number(role) === 2) return 'bg-violet-100 text-violet-700'
  if (Number(role) === 1) return 'bg-amber-100 text-amber-700'
  return 'bg-blue-100 text-blue-700'
}

function getRoleBadge(role) {
  if (Number(role) === 2) return 'bg-violet-50 text-violet-700 ring-1 ring-violet-200'
  if (Number(role) === 1) return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
  return 'bg-sky-50 text-sky-700 ring-1 ring-sky-200'
}

function getStatusBadge(status) {
  if (Number(status) === 0) return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
  if (Number(status) === 1) return 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
  return 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
}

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
    <AdminLayout
      title="Users"
      subtitle="Quan ly users voi bo loc nhanh, bang du lieu ro rang va khu vuc chi tiet de thao tac an toan hon."
    >
      <Toast toast={toast} onClose={() => setToast(null)} />

      <section className="mb-8 rounded-[30px] border border-white/80 bg-white/90 p-4 shadow-[0_18px_60px_rgba(15,23,42,0.08)] backdrop-blur">
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.7fr)_repeat(4,minmax(0,0.75fr))]">
          <label className="flex h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 transition focus-within:border-blue-300 focus-within:bg-white focus-within:shadow-sm">
            <span className="material-symbols-outlined text-[20px] text-slate-400">search</span>
            <input
              value={filters.keyword}
              onChange={(event) => handleFilterChange('keyword', event.target.value)}
              placeholder="Tim full name, email..."
              className="h-full w-full bg-transparent text-sm font-medium text-slate-700 outline-none placeholder:text-slate-400"
            />
          </label>

          <label className="relative">
            <select
              value={filters.role}
              onChange={(event) => handleFilterChange('role', event.target.value)}
              className="h-12 w-full appearance-none rounded-2xl border border-slate-200 bg-slate-50 px-4 pr-10 text-sm font-medium text-slate-700 outline-none transition hover:bg-white focus:border-blue-300 focus:bg-white focus:shadow-sm"
            >
              <option value="">Tat ca role</option>
              <option value="0">Candidate</option>
              <option value="1">Employer</option>
              <option value="2">Admin</option>
            </select>
            <span className="material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[20px] text-slate-400">
              expand_more
            </span>
          </label>

          <label className="relative">
            <select
              value={filters.status}
              onChange={(event) => handleFilterChange('status', event.target.value)}
              className="h-12 w-full appearance-none rounded-2xl border border-slate-200 bg-slate-50 px-4 pr-10 text-sm font-medium text-slate-700 outline-none transition hover:bg-white focus:border-blue-300 focus:bg-white focus:shadow-sm"
            >
              <option value="">Tat ca status</option>
              <option value="0">Active</option>
              <option value="1">Banned</option>
              <option value="2">Deleted</option>
            </select>
            <span className="material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[20px] text-slate-400">
              expand_more
            </span>
          </label>

          <label className="relative">
            <select
              value={filters.status_group}
              onChange={(event) => handleFilterChange('status_group', event.target.value)}
              className="h-12 w-full appearance-none rounded-2xl border border-slate-200 bg-slate-50 px-4 pr-10 text-sm font-medium text-slate-700 outline-none transition hover:bg-white focus:border-blue-300 focus:bg-white focus:shadow-sm"
            >
              <option value="">Khong co nhom</option>
              <option value="not_active">Khong active</option>
            </select>
            <span className="material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[20px] text-slate-400">
              expand_more
            </span>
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
            <span className="material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[20px] text-slate-400">
              expand_more
            </span>
          </label>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-8 2xl:grid-cols-[minmax(0,1.35fr)_380px]">
        <section className="overflow-hidden rounded-[30px] border border-white/80 bg-white/95 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Danh sach nguoi dung</h2>
              <p className="mt-1 text-sm text-slate-500">Theo doi nhanh role, trang thai va thao tac tung tai khoan.</p>
            </div>
            <div className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
              {pagination.total} users
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-0">
              <thead>
                <tr className="bg-slate-50/80 text-left text-xs font-bold uppercase tracking-[0.18em] text-slate-400">
                  <th className="px-6 py-4">Nguoi dung</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Vai tro</th>
                  <th className="px-6 py-4">Trang thai</th>
                  <th className="px-6 py-4 text-right">Thao tac</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const isSelected = selectedUser?._id === user._id
                  return (
                    <tr key={user._id} className={isSelected ? 'bg-blue-50/60' : 'transition hover:bg-slate-50/80'}>
                      <td className="border-t border-slate-100 px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`flex h-11 w-11 items-center justify-center rounded-full text-sm font-extrabold ${getAvatarTone(user.role)}`}>
                            {getInitials(user.fullName)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{user.fullName}</p>
                            <p className="mt-1 text-xs font-medium text-slate-400">ID: {user._id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="border-t border-slate-100 px-6 py-4 text-sm font-medium text-slate-600">{user.email}</td>
                      <td className="border-t border-slate-100 px-6 py-4">
                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getRoleBadge(user.role)}`}>
                          {roleLabelMap[user.role] ?? user.role}
                        </span>
                      </td>
                      <td className="border-t border-slate-100 px-6 py-4">
                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getStatusBadge(user.status)}`}>
                          {statusLabelMap[user.status] ?? user.status}
                        </span>
                      </td>
                      <td className="border-t border-slate-100 px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenDetail(user._id)}
                          className={`inline-flex h-10 items-center justify-center rounded-2xl px-4 text-sm font-bold transition ${
                            isSelected
                              ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
                              : 'border border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700'
                          }`}
                        >
                          {isSelected ? 'Dang xem' : 'Xem chi tiet'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {!users.length ? <div className="px-6 py-10 text-sm text-slate-500">Khong co user phu hop bo loc.</div> : null}

          <div className="flex flex-col gap-3 border-t border-slate-100 px-6 py-4 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <span>Trang {pagination.page}/{pagination.total_pages} | {pagination.total} user</span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => handlePageChange(pagination.page - 1)}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-2 font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.total_pages}
                onClick={() => handlePageChange(pagination.page + 1)}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-2 font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </section>

        <aside className="rounded-[30px] border border-white/80 bg-white/95 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          {selectedUser ? (
            <>
              <div className="flex items-start gap-4">
                <div className={`flex h-16 w-16 items-center justify-center rounded-full text-lg font-extrabold ${getAvatarTone(selectedUser.role)}`}>
                  {getInitials(selectedUser.fullName)}
                </div>
                <div className="min-w-0">
                  <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">{selectedUser.fullName}</h2>
                  <p className="mt-1 truncate text-sm text-slate-500">{selectedUser.email}</p>
                </div>
              </div>

              <div className="mt-6 rounded-3xl bg-slate-50 p-4">
                <div className="flex items-center justify-between border-b border-slate-200 py-3 text-sm">
                  <span className="font-semibold text-slate-500">Role</span>
                  <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getRoleBadge(selectedUser.role)}`}>
                    {roleLabelMap[selectedUser.role] ?? selectedUser.role}
                  </span>
                </div>
                <div className="flex items-center justify-between py-3 text-sm">
                  <span className="font-semibold text-slate-500">Status</span>
                  <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getStatusBadge(selectedUser.status)}`}>
                    {statusLabelMap[selectedUser.status] ?? selectedUser.status}
                  </span>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleStatusChange(selectedUser._id, 0)}
                  className="inline-flex h-11 items-center justify-center rounded-2xl bg-blue-600 text-sm font-bold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700"
                >
                  Active
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusChange(selectedUser._id, 1)}
                  className="inline-flex h-11 items-center justify-center rounded-2xl bg-amber-500 text-sm font-bold text-white shadow-md shadow-amber-200 transition hover:bg-amber-600"
                >
                  Ban
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleStatusChange(selectedUser._id, 2)}
                className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 text-sm font-bold text-rose-600 transition hover:bg-rose-100"
              >
                Delete
              </button>
            </>
          ) : (
            <div className="flex min-h-[360px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                <span className="material-symbols-outlined">person_search</span>
              </div>
              <p className="mt-4 text-base font-bold text-slate-800">Chon mot user de xem chi tiet</p>
              <p className="mt-2 text-sm leading-6 text-slate-500">Thong tin role, status va cac thao tac cap nhat se hien thi tai day.</p>
            </div>
          )}
        </aside>
      </div>
    </AdminLayout>
  )
}

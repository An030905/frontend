const ADMIN_MOCK_URL = '/api/admin.json'
const ADMIN_STORAGE_KEY = 'admin-mock-overrides-v1'
const ADMIN_SESSION_KEY = 'admin-mock-session-v1'

let adminMockCache = null

function normalizeText(value) {
  return String(value || '').trim().toLowerCase()
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

async function loadAdminMock() {
  if (adminMockCache) return clone(adminMockCache)
  const res = await fetch(ADMIN_MOCK_URL)
  if (!res.ok) {
    throw new Error(`Khong the tai du lieu admin mock: ${res.status}`)
  }
  adminMockCache = await res.json()
  return clone(adminMockCache)
}

function getOverrides() {
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function setOverrides(next) {
  localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(next))
}

function getSession() {
  try {
    const raw = localStorage.getItem(ADMIN_SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

function setSession(next) {
  localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(next))
}

function clearSession() {
  localStorage.removeItem(ADMIN_SESSION_KEY)
}

function applyOverrides(data) {
  const overrides = getOverrides()

  const users = (data.users || []).map((user) => {
    const patch = overrides.users?.[user._id]
    return patch ? { ...user, ...patch } : user
  })

  const companies = (data.companies || []).map((company) => {
    const patch = overrides.companies?.[company._id]
    return patch ? { ...company, ...patch } : company
  })

  const jobs = (data.jobs || []).map((job) => {
    const patch = overrides.jobs?.[job._id]
    return patch ? { ...job, ...patch } : job
  })

  return { ...data, users, companies, jobs }
}

async function getAdminData() {
  const base = await loadAdminMock()
  return applyOverrides(base)
}

function filterByKeyword(list, fields, keyword) {
  const kw = normalizeText(keyword)
  if (!kw) return list

  return list.filter((item) => fields.some((field) => normalizeText(item[field]).includes(kw)))
}

function filterByExactValue(list, field, value) {
  if (value === undefined || value === null || value === '') return list
  return list.filter((item) => String(item[field]) === String(value))
}

function filterByBoolean(list, field, value) {
  if (value === undefined || value === null || value === '') return list
  const normalized = value === true || value === 'true'
  return list.filter((item) => Boolean(item[field]) === normalized)
}

function withCompany(job, companiesMap) {
  return {
    ...job,
    company: companiesMap.get(job.company_id) || null,
  }
}

function paginate(items, page = 1, limit = 20) {
  const currentPage = Number(page) > 0 ? Number(page) : 1
  const perPage = Number(limit) > 0 ? Number(limit) : 20
  const start = (currentPage - 1) * perPage
  const rows = items.slice(start, start + perPage)

  return {
    items: rows,
    pagination: {
      page: currentPage,
      limit: perPage,
      total: items.length,
      total_pages: Math.max(1, Math.ceil(items.length / perPage)),
    },
  }
}

function saveEntityPatch(group, id, patch) {
  const overrides = getOverrides()
  const currentGroup = overrides[group] || {}
  const currentItem = currentGroup[id] || {}
  const next = {
    ...overrides,
    [group]: {
      ...currentGroup,
      [id]: {
        ...currentItem,
        ...patch,
      },
    },
  }
  setOverrides(next)
}

async function requireAdminSession() {
  const data = await getAdminData()
  const session = getSession()
  const adminUser = data?.auth?.adminUser

  if (!session?.userId || !adminUser || session.userId !== adminUser._id) {
    throw new Error('Admin session da het han. Vui long dang nhap lai.')
  }

  return adminUser
}

export async function adminLogin(body) {
  const data = await getAdminData()
  const adminUser = data?.auth?.adminUser
  const email = normalizeText(body?.email)
  const validEmail = normalizeText(adminUser?.email)
  const password = String(body?.password || '').trim()

  if (!adminUser || !email || email !== validEmail || !password) {
    throw new Error('Thong tin dang nhap admin khong hop le.')
  }

  setSession({
    userId: adminUser._id,
    loggedInAt: new Date().toISOString(),
  })

  return { user: adminUser }
}

export async function adminLogout() {
  clearSession()
  return { success: true }
}

export async function getAdminMe() {
  return requireAdminSession()
}

export async function getAdminDashboardSummary() {
  await requireAdminSession()
  const data = await getAdminData()
  const users = data.users || []
  const companies = data.companies || []
  const jobs = data.jobs || []
  const applications = data.applications || []

  return {
    total_users: users.length,
    unverified_users: users.filter((u) => Number(u.status) !== 0).length,
    total_companies: companies.length,
    unverified_companies: companies.filter((c) => !c.verified).length,
    total_jobs: jobs.length,
    open_jobs: jobs.filter((j) => normalizeText(j.status) === 'open').length,
    total_applications: applications.length,
  }
}

export async function getAdminUsers(params = {}) {
  await requireAdminSession()
  const data = await getAdminData()
  let filtered = filterByKeyword(data.users || [], ['fullName', 'email', 'username', 'phone'], params.keyword)
  filtered = filterByExactValue(filtered, 'role', params.role)
  if (params.status_group === 'not_active') {
    filtered = filtered.filter((user) => Number(user.status) !== 0)
  } else {
    filtered = filterByExactValue(filtered, 'status', params.status)
  }
  const paged = paginate(filtered, params.page, params.limit)
  return {
    users: paged.items,
    pagination: paged.pagination,
  }
}

export async function getAdminUserDetail(userId) {
  await requireAdminSession()
  const data = await getAdminData()
  const user = (data.users || []).find((item) => item._id === userId)
  if (!user) throw new Error('Khong tim thay user.')
  return user
}

export async function updateAdminUserStatus(userId, status) {
  await requireAdminSession()
  const normalizedStatus = Number(status)
  saveEntityPatch('users', userId, { status: normalizedStatus })
  const updated = await getAdminUserDetail(userId)
  return updated
}

export async function getAdminCompanies(params = {}) {
  await requireAdminSession()
  const data = await getAdminData()
  let filtered = filterByKeyword(data.companies || [], ['company_name', 'website', 'address'], params.keyword)
  filtered = filterByBoolean(filtered, 'verified', params.verified)
  const paged = paginate(filtered, params.page, params.limit)
  return {
    companies: paged.items,
    pagination: paged.pagination,
  }
}

export async function getAdminCompanyDetail(companyId) {
  await requireAdminSession()
  const data = await getAdminData()
  const company = (data.companies || []).find((item) => item._id === companyId)
  if (!company) throw new Error('Khong tim thay company.')
  return company
}

export async function getAdminCompanyJobs(companyId, params = {}) {
  await requireAdminSession()
  const data = await getAdminData()
  const companiesMap = new Map((data.companies || []).map((company) => [company._id, company]))
  let scoped = (data.jobs || []).filter((job) => job.company_id === companyId).map((job) => withCompany(job, companiesMap))
  scoped = filterByExactValue(scoped, 'status', params.status)
  const filtered = filterByKeyword(scoped, ['title', 'location', 'job_type', 'level'], params.keyword)
  const paged = paginate(filtered, params.page, params.limit)
  return {
    jobs: paged.items,
    pagination: paged.pagination,
  }
}

export async function getAdminCompanyApplications(companyId, params = {}) {
  await requireAdminSession()
  const data = await getAdminData()
  const usersMap = new Map((data.users || []).map((user) => [user._id, user]))
  const jobsMap = new Map((data.jobs || []).map((job) => [job._id, job]))

  let scoped = (data.applications || [])
    .filter((application) => application.company_id === companyId)
    .map((application) => ({
      ...application,
      user: usersMap.get(application.user_id) || null,
      job: jobsMap.get(application.job_id) || null,
    }))

  scoped = filterByExactValue(scoped, 'status', params.status)
  scoped = filterByExactValue(scoped, 'job_id', params.jobId)
  scoped = filterByExactValue(scoped, 'user_id', params.candidateId)
  const filtered = filterByKeyword(scoped, ['status'], params.keyword)
  const paged = paginate(filtered, params.page, params.limit)
  return {
    applications: paged.items,
    pagination: paged.pagination,
  }
}

export async function updateAdminCompanyStatus(companyId, verified) {
  await requireAdminSession()
  saveEntityPatch('companies', companyId, { verified: Boolean(verified) })
  const updated = await getAdminCompanyDetail(companyId)
  return updated
}

export async function getAdminJobs(params = {}) {
  await requireAdminSession()
  const data = await getAdminData()
  const companiesMap = new Map((data.companies || []).map((company) => [company._id, company]))

  let jobs = (data.jobs || []).map((job) => withCompany(job, companiesMap))
  jobs = filterByExactValue(jobs, 'company_id', params.companyId)
  jobs = filterByExactValue(jobs, 'status', params.status)
  jobs = filterByExactValue(jobs, 'moderation_status', params.moderation_status)
  const filtered = filterByKeyword(jobs, ['title', 'location', 'level', 'job_type'], params.keyword)
  const paged = paginate(filtered, params.page, params.limit)

  return {
    jobs: paged.items,
    pagination: paged.pagination,
  }
}

export async function getAdminJobDetail(jobId) {
  await requireAdminSession()
  const data = await getAdminData()
  const companiesMap = new Map((data.companies || []).map((company) => [company._id, company]))
  const job = (data.jobs || []).find((item) => item._id === jobId)
  if (!job) throw new Error('Khong tim thay job.')

  return withCompany(job, companiesMap)
}

export async function updateAdminJobStatus(jobId, status) {
  await requireAdminSession()
  const normalizedStatus = normalizeText(status)
  if (!['draft', 'open', 'paused', 'closed', 'expired'].includes(normalizedStatus)) {
    throw new Error('status job khong hop le.')
  }

  saveEntityPatch('jobs', jobId, { status: normalizedStatus })
  const updated = await getAdminJobDetail(jobId)
  return updated
}

export async function updateAdminJobModerationStatus(jobId, body) {
  await requireAdminSession()
  const moderationStatus = normalizeText(body?.moderation_status)
  if (!['active', 'blocked'].includes(moderationStatus)) {
    throw new Error('moderation_status khong hop le.')
  }

  const patch = { moderation_status: moderationStatus }
  if (moderationStatus === 'blocked') {
    patch.blocked_reason = body?.blocked_reason || ''
  } else {
    patch.blocked_reason = ''
  }

  saveEntityPatch('jobs', jobId, patch)
  const updated = await getAdminJobDetail(jobId)
  return updated
}

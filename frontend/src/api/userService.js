const USER_MOCK_URL = '/api/user.json'
const USER_PROFILE_OVERRIDES_KEY = 'user-profile-overrides-v1'
const USER_SETTING_OVERRIDES_KEY = 'user-setting-overrides-v1'
const USER_SECURITY_KEY = 'user-security-overrides-v1'

let userMockCache = null

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

async function loadUserMock() {
  if (userMockCache) return clone(userMockCache)
  const response = await fetch(USER_MOCK_URL)
  if (!response.ok) {
    throw new Error(`Khong the tai user mock: ${response.status}`)
  }
  userMockCache = await response.json()
  return clone(userMockCache)
}

function getStoredObject(key) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function setStoredObject(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

export async function getMyProfile() {
  const mock = await loadUserMock()
  const overrides = getStoredObject(USER_PROFILE_OVERRIDES_KEY)
  return {
    ...mock.me,
    ...overrides,
  }
}

export async function getPublicProfile(userName) {
  const profile = await getMyProfile()
  if (String(userName || '').toLowerCase() !== String(profile.username || '').toLowerCase()) {
    throw new Error('Khong tim thay profile public.')
  }
  return profile
}

export async function updateMyProfile(payload) {
  const current = await getMyProfile()
  const next = {
    fullName: payload?.fullName ?? current.fullName ?? '',
    bio: payload?.bio ?? current.bio ?? '',
    address: payload?.address ?? current.address ?? '',
    skills: Array.isArray(payload?.skills) ? payload.skills : current.skills ?? [],
  }
  setStoredObject(USER_PROFILE_OVERRIDES_KEY, next)
  return getMyProfile()
}

export async function getUserSetting() {
  const mock = await loadUserMock()
  const overrides = getStoredObject(USER_SETTING_OVERRIDES_KEY)
  return {
    ...mock.setting,
    ...overrides,
  }
}

export async function updateUserSetting(payload) {
  const current = await getUserSetting()
  const next = {
    phone: payload?.phone ?? current.phone ?? '',
  }
  setStoredObject(USER_SETTING_OVERRIDES_KEY, next)
  return getUserSetting()
}

export async function resendVerificationMail() {
  return {
    success: true,
    message: 'Da gui lai email xac minh.',
  }
}

export async function requestChangePasswordOtp() {
  const security = getStoredObject(USER_SECURITY_KEY)
  const next = {
    ...security,
    otpCode: '123456',
    otpRequestedAt: new Date().toISOString(),
  }
  setStoredObject(USER_SECURITY_KEY, next)
  return {
    success: true,
    otpCode: next.otpCode,
  }
}

export async function setNewPasswordWithOtp(payload) {
  const newPassword = String(payload?.newPassword || '').trim()
  const confirmNewPassword = String(payload?.confirmNewPassword || '').trim()
  const otpCode = String(payload?.OtpCode || '').trim()
  const security = getStoredObject(USER_SECURITY_KEY)

  if (!newPassword || !confirmNewPassword || !otpCode) {
    throw new Error('Can nhap day du OTP va mat khau moi.')
  }

  if (newPassword !== confirmNewPassword) {
    throw new Error('Mat khau moi va xac nhan mat khau khong khop.')
  }

  if (!security.otpCode || otpCode !== security.otpCode) {
    throw new Error('OTP khong hop le.')
  }

  setStoredObject(USER_SECURITY_KEY, {
    passwordUpdatedAt: new Date().toISOString(),
    otpCode: '',
    otpRequestedAt: '',
  })

  return {
    success: true,
    message: 'Da dat mat khau moi bang OTP.',
  }
}

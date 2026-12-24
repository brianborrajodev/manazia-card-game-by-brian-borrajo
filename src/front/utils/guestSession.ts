export const GUEST_SESSION_STORAGE_KEY = 'manazia-guest-session'

export function startGuestSession(): void {
  if (typeof sessionStorage === 'undefined') return
  try {
    sessionStorage.setItem(GUEST_SESSION_STORAGE_KEY, 'active')
  } catch {
    // Sin almacenamiento temporal, la sesión solo dura mientras la pestaña siga montada.
  }
}

export function hasGuestSession(): boolean {
  if (typeof sessionStorage === 'undefined') return false
  try {
    return sessionStorage.getItem(GUEST_SESSION_STORAGE_KEY) === 'active'
  } catch {
    return false
  }
}

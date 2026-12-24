export const TERMS_ACCEPTANCE_STORAGE_KEY = 'manazia-terms-acceptance'

export function hasAcceptedTerms(): boolean {
  if (typeof sessionStorage === 'undefined') return false
  try {
    return sessionStorage.getItem(TERMS_ACCEPTANCE_STORAGE_KEY) === 'accepted'
  } catch {
    return false
  }
}

export function acceptTerms(): void {
  if (typeof sessionStorage === 'undefined') return
  try {
    sessionStorage.setItem(TERMS_ACCEPTANCE_STORAGE_KEY, 'accepted')
  } catch {
    // La aceptación se mantiene en memoria durante la sesión si el almacenamiento no está disponible.
  }
}

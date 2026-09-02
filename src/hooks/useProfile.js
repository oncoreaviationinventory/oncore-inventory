import { useAuth } from '../context/AuthContext'

export function useProfile() {
  const { profile } = useAuth()
  const first = profile?.first_name || ''
  const last  = profile?.last_name  || ''
  const fullName = [first, last].filter(Boolean).join(' ')
  const initials = first && last
    ? `${first[0]}${last[0]}`.toUpperCase()
    : (first || last)
      ? (first || last)[0].toUpperCase()
      : '?'
  return { profile, fullName, initials }
}

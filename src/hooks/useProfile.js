import { useAuth } from '../context/AuthContext'

export function useProfile() {
  const { profile } = useAuth()
  const fullName = profile ? `${profile.first_name} ${profile.last_name}` : ''
  const initials = profile ? `${profile.first_name[0]}${profile.last_name[0]}`.toUpperCase() : ''
  return { profile, fullName, initials }
}

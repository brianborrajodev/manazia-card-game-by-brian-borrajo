import { useNavigate } from 'react-router-dom'

export function BackButton({ fallback, className, label }: { fallback: string; className: string; label: string }) {
  const navigate = useNavigate()
  return <button className={`back-navigation ${className}`} type="button" onClick={() => navigate(fallback)}>{label}</button>
}

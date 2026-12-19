import { useNavigate } from 'react-router-dom'
import { ArrowBackIcon } from './ArrowBackIcon'

export function BackButton({ fallback, className, label }: { fallback: string; className: string; label: string }) {
  const navigate = useNavigate()
  return <button className={`back-navigation ${className}`} type="button" onClick={() => navigate(fallback)}><ArrowBackIcon /><span className="back-label-full">{label.replace(/^←\s*/, '')}</span><span className="back-label-mobile">Volver</span></button>
}

import astaPortrait from '../assets/images/cards/asta.jpg'
import guestLogo from '../assets/images/ui/guest-logo.png'

export function GuestProfile({ name = 'Invitado' }: { name?: string }) {
  return (
    <span className="guest-profile" aria-label={`Perfil: ${name}`}>
      <img src={name === 'Invitado' ? guestLogo : astaPortrait} alt="" aria-hidden="true" />
      <span>{name}</span>
    </span>
  )
}

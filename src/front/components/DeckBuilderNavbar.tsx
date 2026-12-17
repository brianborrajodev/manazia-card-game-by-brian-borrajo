import { SiteNavbar } from './SiteNavbar'

type DeckBuilderNavbarProps = {
  backTo: string
  backLabel: string
  profileName?: string
  playerIndex?: 0 | 1
}

export function DeckBuilderNavbar(props: DeckBuilderNavbarProps) {
  return <SiteNavbar {...props} fixed={false} />
}

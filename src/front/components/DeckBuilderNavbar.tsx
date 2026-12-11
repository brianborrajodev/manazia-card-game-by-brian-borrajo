import { SiteNavbar } from './SiteNavbar'

type DeckBuilderNavbarProps = {
  backTo: string
  backLabel: string
  profileName?: string
}

export function DeckBuilderNavbar(props: DeckBuilderNavbarProps) {
  return <SiteNavbar {...props} fixed={false} />
}

import { useLocation } from 'react-router-dom'
import { InitialSelectionPage } from '../pages/InitialSelectionPage'

export function PvPDeckBuilderRoute() {
  const location = useLocation()
  const state = location.state as { playerNames: [string, string] } | null
  return <InitialSelectionPage playerNames={state!.playerNames} pvpDeckBuilderOnly />
}

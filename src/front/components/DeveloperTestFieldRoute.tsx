import { LocalDuelPage } from '../pages/LocalDuelPage'
import { createDeveloperTestPlayers } from '../pages/InitialSelectionPage'

const developerTestPlayers = createDeveloperTestPlayers()

export function DeveloperTestFieldRoute() {
  return <LocalDuelPage initialPlayers={developerTestPlayers} developerMode />
}

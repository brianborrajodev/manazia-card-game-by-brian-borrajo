import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

export type AppRoutePages = {
  welcome: ReactNode
  login: ReactNode
  guest: ReactNode
  guestStart: ReactNode
  guestDeckBuilder: ReactNode
  modeDeckBuilder: ReactNode
  lobby: ReactNode
  tutorial: ReactNode
  deckCollection: ReactNode
  aiDifficulty: ReactNode
  aiDeckConfirmed: ReactNode
  localDeckConfirmed: ReactNode
  localDeckEdit: ReactNode
  localSetup: ReactNode
  localDeckBuilder: ReactNode
  localSelection: ReactNode
  localGame: ReactNode
  developerTestField: ReactNode
}

export function AppRoutes({ pages }: { pages: AppRoutePages }) {
  return (
    <Routes>
      <Route path="/" element={pages.welcome} />
      <Route path="/home" element={pages.welcome} />
      <Route path="/login" element={pages.login} />
      <Route path="/guest" element={pages.guest} />
      <Route path="/guest/start" element={pages.guestStart} />
      <Route path="/guest/deck-builder" element={pages.guestDeckBuilder} />
      <Route path="/local/:mode/deck-builder" element={pages.modeDeckBuilder} />
      <Route path="/lobby" element={pages.lobby} />
      <Route path="/tutorial" element={pages.tutorial} />
      <Route path="/decks/:mode" element={pages.deckCollection} />
      <Route path="/ai/difficulty" element={pages.aiDifficulty} />
      <Route path="/local/ai/deck-confirmed" element={pages.aiDeckConfirmed} />
      <Route path="/local/pvp/deck-confirmed" element={pages.localDeckConfirmed} />
      <Route path="/local/pvp/deck-edit" element={pages.localDeckEdit} />
      <Route path="/local/setup" element={pages.localSetup} />
      <Route path="/local/deck-builder" element={pages.localDeckBuilder} />
      <Route path="/local/selection" element={pages.localSelection} />
      <Route path="/local/game" element={pages.localGame} />
      <Route path="/local/dev-field" element={pages.developerTestField} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

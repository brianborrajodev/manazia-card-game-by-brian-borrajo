import { useState } from 'react'

const TERMS = [
  'Manazia es un prototipo de juego de cartas que funciona exclusivamente de forma local y offline.',
  'El acceso se realiza como invitado; el inicio de sesión y el modo online no están disponibles en esta versión.',
  'El juego se ofrece tal cual, sin garantías de disponibilidad ni de conservación de partidas o mazos.',
  'Es un proyecto independiente y no oficial; las marcas y personajes pertenecen a sus respectivos titulares.',
  'Puedes dejar de jugar en cualquier momento cerrando la pestaña del navegador.',
]

export function TermsAcceptanceModal({ onAccept }: { onAccept: () => void }) {
  const [showTerms, setShowTerms] = useState(false)
  return (
    <div className="terms-backdrop">
      <section
        className="terms-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="terms-title"
        aria-describedby="terms-description"
      >
        <p className="eyebrow">Antes de empezar</p>
        <h2 id="terms-title">Términos y condiciones</h2>
        <p id="terms-description">
          Para comenzar a jugar, revisa y acepta las condiciones de uso de Manazia.
        </p>
        <button
          className="terms-toggle"
          type="button"
          aria-expanded={showTerms}
          aria-controls="terms-details"
          onClick={() => setShowTerms((open) => !open)}
        >
          {showTerms ? 'Ocultar términos' : 'Leer términos'}
        </button>
        {showTerms && (
          <div id="terms-details" className="terms-details">
            <ol>
              {TERMS.map((term) => <li key={term}>{term}</li>)}
            </ol>
            <p className="terms-note">Al pulsar «Aceptar» confirmas que has leído y aceptas estas condiciones.</p>
          </div>
        )}
        <div className="terms-actions">
          <button className="action-button action-primary" type="button" autoFocus onClick={onAccept}>Aceptar</button>
        </div>
      </section>
    </div>
  )
}

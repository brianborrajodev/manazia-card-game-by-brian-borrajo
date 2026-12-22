import { useId, useState } from 'react'

const PAYPAL_DONATION_EMAIL = 'brianborrajootalvaro@gmail.com'
const CURRENCY = 'USD'

export function PaypalDonationButton({ className = '' }: { className?: string }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState('1')

  function handleDonate() {
    const value = Number(amount)
    if (!Number.isFinite(value) || value < 1) return
    const formatted = value.toFixed(2)
    const url = `https://www.paypal.com/cgi-bin/webscr?cmd=_donations&business=${encodeURIComponent(PAYPAL_DONATION_EMAIL)}&currency_code=${CURRENCY}&amount=${encodeURIComponent(formatted)}&item_name=Manazia`
    window.open(url, '_blank', 'noopener,noreferrer')
    setOpen(false)
  }

  const isValid = Number(amount) >= 1

  return (
    <div className={`paypal-donation ${className}`.trim()}>
      <button type="button" className="paypal-donation-toggle" onClick={() => setOpen(true)}>
        <span className="paypal-donation-heart" aria-hidden="true">♥</span>
        Apoyar el proyecto
        <span className="paypal-donation-heart" aria-hidden="true">♥</span>
      </button>

      {open && (
        <div className="paypal-donation-modal-backdrop" role="dialog" aria-modal="true" aria-label="Donación por PayPal" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false) }}>
          <div className="paypal-donation-modal">
            <div className="paypal-donation-modal-header">
              <p className="paypal-donation-modal-title">¿Quieres apoyar el proyecto?</p>
              <button type="button" className="paypal-donation-modal-close" aria-label="Cerrar" onClick={() => setOpen(false)}>✕</button>
            </div>
            <div className="paypal-donation-form" aria-label="Donación por PayPal">
              <label className="paypal-donation-label" htmlFor={`${id}-amount`}>
                Elige el monto de tu donación
              </label>
              <div className="paypal-donation-row">
                <input
                  id={`${id}-amount`}
                  className="paypal-donation-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="1"
                  value={amount}
                  onChange={(e) => { if (/^\d*$/.test(e.target.value)) setAmount(e.target.value) }}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleDonate() }}
                />
                <span className="paypal-donation-currency">{CURRENCY}</span>
              </div>
              <p className="paypal-donation-minimum">La cantidad mínima para donar es de 1 dólar.</p>
              <button type="button" className="paypal-donation-submit" onClick={handleDonate} disabled={!isValid}>
                Donar con PayPal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

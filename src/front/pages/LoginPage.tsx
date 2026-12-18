import { BackButton } from '../components/BackButton'
import loginBackgroundVideo from '../assets/videos/backgrounds/background-login-disabled.mp4'

export function LoginPage() {
  return (
    <main className="simple-screen login-screen relative grid place-items-center bg-[#090b0d] text-[#eee8da]">
      <video className="login-background-video" src={loginBackgroundVideo} preload="metadata" autoPlay loop muted playsInline aria-hidden="true" tabIndex={-1} />
      <div className="login-background-shade" aria-hidden="true" />
      <section className="simple-card">
        <h1>Iniciar sesión</h1>
        <p className="intro">El modo online y las cuentas de jugador no están disponibles por ahora.</p>
        <div className="login-unavailable" role="status" id="login-status">
          <span>Modo online no disponible</span>
        </div>
        <form className="login-form" aria-describedby="login-status">
          <fieldset disabled>
            <legend>Datos de acceso</legend>
            <label htmlFor="email">Correo electrónico</label>
            <input id="email" name="email" type="email" autoComplete="email" placeholder="nombre@ejemplo.com" />
            <label htmlFor="password">Contraseña</label>
            <input id="password" name="password" type="password" autoComplete="current-password" placeholder="Tu contraseña" />
            <button className="action-button action-primary" type="submit">Entrar</button>
          </fieldset>
        </form>
        <p className="form-note">El inicio de sesión y el registro llegarán en futuras actualizaciones, según el apoyo que reciba el proyecto. Por ahora, Manazia se puede jugar solo en modo offline.</p>
        <BackButton className="back-link" fallback="/" label="Volver al inicio" />
      </section>
    </main>
  )
}

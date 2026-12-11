import { BackButton } from '../components/BackButton'

export function LoginPage() {
  return (
    <main className="simple-screen relative grid min-h-svh place-items-center overflow-hidden bg-[#090b0d] text-[#eee8da]">
      <section className="simple-card">
        <p className="eyebrow">Tu leyenda te espera</p>
        <h1>Iniciar sesión</h1>
        <p className="intro">Accede a tu cuenta para continuar tu aventura.</p>
        <form className="login-form" onSubmit={(event) => event.preventDefault()}>
          <label htmlFor="email">Correo electrónico</label>
          <input id="email" name="email" type="email" autoComplete="email" placeholder="nombre@ejemplo.com" required />
          <label htmlFor="password">Contraseña</label>
          <input id="password" name="password" type="password" autoComplete="current-password" placeholder="Tu contraseña" required />
          <button className="action-button action-primary" type="submit">Entrar</button>
        </form>
        <p className="form-note">El acceso a cuentas estará disponible próximamente.</p>
        <BackButton className="back-link" fallback="/" label="Volver al inicio" />
      </section>
    </main>
  )
}

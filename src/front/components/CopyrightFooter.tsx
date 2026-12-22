export function CopyrightFooter({ className = '' }: { className?: string } = {}) {
  return (
    <footer className={`site-copyright-footer ${className}`.trim()}>
      © 2026 Manazia · Juego creado por Brian Borrajo Otalvaro
    </footer>
  )
}

# ADR-0003: Guardar mazos de invitado en la sesión del navegador

- **Estado:** Aceptado
- **Fecha:** 2026-12-06

## Contexto

El prototipo permite a una persona invitada construir y reutilizar mazos, pero no dispone de autenticación ni backend. El estado en memoria no bastaría para recorrer varias rutas de preparación.

## Decisión

Guardar los mazos de invitado en `sessionStorage`, bajo la clave `GUEST_DECKS_STORAGE_KEY` definida en `InitialSelectionPage.tsx` (`manazia-guest-decks`). La persistencia se limita a la sesión actual del navegador.

## Consecuencias

- Los mazos sobreviven a la navegación y recargas dentro de la sesión, pero no se sincronizan ni se guardan permanentemente.
- No almacenar secretos ni datos de cuenta en este mecanismo.
- Si se incorpora persistencia de cuenta, deberá diseñarse como una capacidad distinta y migrar explícitamente el flujo correspondiente.

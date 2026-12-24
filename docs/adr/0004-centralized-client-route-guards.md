# ADR-0004: Protección centralizada de rutas y espejo temporal del setup del duelo

- **Estado:** Aceptado
- **Fecha:** 2026-12-24

## Contexto

Las rutas de construcción de mazos, confirmaciones, selección y partida dependen de estado transmitido mediante `location.state`. Los controles estaban repartidos entre páginas y adaptadores de ruta, con criterios distintos (algunos solo comprobaban que el mazo no estuviera vacío) y sin cubrir `/guest/deck-builder`. Además, recargar `/local/game` (F5) borra `location.state`, por lo que un duelo en curso no podía recuperarse.

No existe backend ni cuentas, así que no hay una sesión autenticada que valide: las condiciones de acceso son únicamente estado del flujo en cliente.

## Decisión

- Centralizar el control en `RouteGuard` dentro de `src/front/routes.tsx`, apoyado en la función pura `getProtectedRouteRedirect` de `src/front/utils/routeGuards.ts`. Las páginas y adaptadores de ruta ya no contienen redirecciones de guard.
- Validar los datos según el paso: nombres no vacíos, mazos de 10 cartas, dificultades válidas (`Fácil`, `Medio`, `Difícil`), índices de jugador y de espacio de invitado válidos, y jugadores con `deck + hand === 10` en `/local/game`.
- Redirigir siempre al paso válido más cercano del flujo (`/guest`, `/ai/difficulty`, `/lobby` o `/local/setup`) con `replace`, en lugar de enviar todo a `/`.
- Espejar únicamente el setup del duelo (jugadores, mazos, manos y dificultad) en `sessionStorage` bajo `manazia-duel-setup` (`src/front/utils/duelSetupStorage.ts`), para que `/local/game` sobreviva a F5. El estado completo de la partida no se persiste: tras recargar, el duelo se reinicia desde el turno 1 con el mismo setup. El espejo se limpia al terminar o rendirse la partida (excepto en los modos de prueba y tutorial).
- Restringir `/guest/start`, `/guest` y `/lobby` a la sesión activa del navegador: al pulsar «Jugar como invitado» en home se escribe `manazia-guest-session` en `sessionStorage` (`src/front/utils/guestSession.ts`). Sin ese marcador (por ejemplo al pegar la URL en una pestaña nueva), el guard devuelve a `/`. También `/guest/deck-builder` exige sesión activa.
- `/local/dev-field` y `/` permanecen accesibles sin guard.

## Consecuencias

- Añadir una ruta protegida exige registrar su condición en `routeGuards.ts`, en lugar de duplicar `<Navigate>` en componentes.
- La protección disuade accesos por URL directa o estado manipulado, pero no es una barrera de seguridad: cualquier cliente puede construir `location.state` o `sessionStorage`.
- Si en el futuro se incorporan cuentas o persistencia real de partidas, este guard debe convivir o sustituirse por validación de sesión y estado de servidor.

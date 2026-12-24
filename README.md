# Manazia

Manazia es un prototipo de juego de cartas 1 contra 1 inspirado en *Black Clover*. Por ahora, el juego es **solo offline**: incluye un tutorial guiado, partidas contra una IA (con dificultad seleccionable), PvP local compartiendo un dispositivo y un campo de pruebas para desarrolladores.

El modo online, junto con el inicio de sesión y el registro, no estará disponible hasta futuras actualizaciones, según el apoyo que reciba el proyecto. La pantalla de acceso que aparece en la aplicación es solo una maqueta informativa.

## Estado actual

- **Solo offline por ahora**: no hay modo online, cuentas reales, inicio de sesión ni registro disponibles. Estas funciones quedan pendientes para futuras actualizaciones, según el apoyo que reciba el proyecto.
- Tutorial guiado dentro del campo de batalla contra una IA fácil, que explica los contadores de vida, mano, mazo y tiempo, el maná, el coste y disponibilidad de cartas, la invocación, las estadísticas, los ataques y los turnos. La IA roba normalmente, empieza a invocar en su segundo turno y omite ataques aproximadamente uno de cada tres turnos; al terminar se muestra el resultado antes de continuar como invitado o volver al lobby.
- Al entrar como invitado, se puede ir directamente a preparar el mazo o completar primero el tutorial guiado.
- Colección de cartas con selección de mazos de **10 cartas** y mano inicial de **3**.
- Partidas con **30 puntos de vida**, turnos de **60 segundos**, maná creciente hasta **12** y mano limitada a **9** cartas.
- Ataques planificados contra unidades o el héroe, que se resuelven al terminar el turno.
- Habilidades de cartas, efectos de estado, armadura, provocación y daño por agotamiento.
- Lucifero cuesta **12 de maná**, es inmune a efectos secundarios y al entrar reduce en 2 el ataque y la vida de todos los enemigos.
- Los mazos de invitado se guardan en `sessionStorage`; no son persistentes entre sesiones del navegador.
- Al entrar en `/` se muestra un modal de términos y condiciones con «Aceptar» y «Leer términos»; la aceptación se recuerda en `sessionStorage` y los términos se pueden consultar de nuevo desde el enlace «Términos y condiciones» de la pantalla de inicio.
- Las rutas del flujo (construcción de mazos, confirmaciones, selección y partida) están protegidas por un guard centralizado que valida el estado del cliente y redirige al paso válido más cercano cuando faltan datos. `/guest/start`, `/guest` y `/lobby` requieren sesión activa: se marca al pulsar «Jugar como invitado» en `sessionStorage`, por lo que abrirlas en una pestaña nueva sin esa sesión devuelve a `/`. El setup de `/local/game` se espeja en `sessionStorage`, de modo que recargar la página conserva jugadores y mazos aunque la partida reinicia desde el turno 1.
- El campo de pruebas permite añadir cualquier carta sin coste a cualquiera de los dos lados, respetando el máximo de 6 unidades por lado; sigue accesible mediante la ruta `/local/dev-field`.

En el modo local, los participantes preparan sus mazos y revisan la mano inicial por turnos. En el modo contra IA, la IA ocupa el lado superior y el jugador el inferior.

## Requisitos y comandos

Requiere Node.js y npm. Desde la raíz del proyecto:

```bash
npm install
npm run dev       # servidor de desarrollo
npm run build     # comprobación TypeScript y compilación de producción
npm run lint      # ESLint
npm test          # pruebas Vitest
```

Para probar el build localmente, ejecuta `npm run preview` después de compilar. La compilación fija objetivos CSS compatibles (`build.cssTarget` en `vite.config.ts`, ver ADR-0006) para que los media queries de producción mantengan la sintaxis `min-width`/`max-width` igual que en desarrollo.

### Despliegue estático (por ejemplo Render)

Configura el sitio estático con **Build Command** `npm ci && npm run build`, **Publish Directory** `dist` y **Node.js 22** (o la variable `NODE_VERSION=22`), y despliega desde la rama deseada (por ejemplo `develop`). Tras cambiar la rama o los ajustes de build, usa un despliegue manual con limpieza de caché y recarga forzada en el navegador para descartar CSS obsoleto.

### Docker

Con Docker y Docker Compose con soporte para Watch:

```bash
docker compose up --watch --build
```

Vite queda disponible en [http://localhost:5173](http://localhost:5173). Detén el proceso con `Ctrl+C` y ejecuta `docker compose down`.

## Organización del código

- `src/front/routes.tsx`: declaraciones centralizadas de React Router y guard de acceso; la bienvenida está disponible en `/`.
- `src/front/utils/routeGuards.ts`, `src/front/utils/guestSession.ts` y `src/front/utils/duelSetupStorage.ts`: validación de acceso por ruta, marcador de sesión de invitado y espejo temporal del setup del duelo.
- `src/front/utils/termsAcceptance.ts` y `src/front/components/TermsAcceptanceModal.tsx`: aceptación de términos y modal bloqueante de la pantalla de inicio.
- `src/front/App.tsx`: composición del navbar y páginas registradas en las rutas.
- `src/front/pages/`: pantallas, cada una en su propio archivo TSX.
- `src/front/components/`: componentes reutilizables y adaptadores de ruta.
- `src/front/pages/InitialSelectionPage.tsx`: catálogo de cartas, construcción de mazos y selección de mano inicial.
- `src/front/pages/TutorialPage.tsx`: preparación de la partida guiada contra la IA.
- `src/front/pages/GuestTutorialChoicePage.tsx`: elección de tutorial o acceso directo al flujo de invitado.
- `src/front/pages/LocalDuelPage.tsx`: estado y reglas de la partida local y contra IA.
- `src/front/utils/cardArtwork.ts`: asociación de tipos de carta con sus ilustraciones.
- `src/front/utils/shuffle.ts`: barajado genérico e inmutable de listas.
- `src/front/components/SiteNavbar.tsx`: navbar global Tailwind, compartido por lobby, configuración y construcción de mazos, dimensionado respecto al viewport.
- `src/front/styles/`: estilos de las pantallas y estilos globales.
- `src/front/tests/`: pruebas de frontend; `src/back/tests/`: pruebas de backend (preparado para cuando exista backend).
- `docs/design/`: diseño SVG de Figma; `src/front/assets/images/backgrounds/`: fondos rasterizados de la aplicación; `docs/database/`: propuesta de esquema de datos, no conectada a un backend.
- `docs/adr/`: decisiones de arquitectura aceptadas.

Las decisiones que condicionan cambios futuros están resumidas en [`AGENTS.md`](AGENTS.md). No hay actualmente servidor, persistencia de cuentas ni lógica de partidas online; el proyecto se mantiene como experiencia offline hasta futuras actualizaciones, según el apoyo que reciba.

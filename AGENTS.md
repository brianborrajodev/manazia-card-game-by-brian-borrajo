# Guía para contribuir a Manazia

## Estado y alcance

- El proyecto es una aplicación cliente React + TypeScript + Vite. No existe backend conectado: login, cuentas y juego online no deben describirse ni implementarse como si ya estuvieran disponibles.
- La propuesta de base de datos vive en `docs/database/`; es documentación de diseño, no una fuente de datos activa.
- La navegación y composición de pantallas están en `src/front/pages/App.tsx`. Las reglas y el reducer del duelo están en `src/front/pages/LocalDuelPage.tsx`; la selección de cartas y mazos, en `src/front/pages/InitialSelectionPage.tsx`.

## Reglas para cambios

- Mantén las reglas de la partida en las funciones de estado/reducer existentes y respeta el flujo de acciones. No dupliques reglas en componentes de presentación.
- Trata el estado del reducer como inmutable: crea copias antes de modificar jugadores, mazos, manos o unidades.
- Los mazos de juego contienen 10 cartas; la mano empieza con 3 y tiene un límite de 9. Si cambias estos valores o la preparación, actualiza la interfaz, pruebas y documentación relacionada.
- Los mazos de invitado se guardan temporalmente en `sessionStorage` con `GUEST_DECKS_STORAGE_KEY`; no los presentes como almacenamiento permanente.
- Conserva la separación existente entre páginas, lógica de partida, estilos e ilustraciones. Usa `getCardArtwork` para resolver ilustraciones de cartas en vez de construir rutas de imagen en cada vista.
- Los estilos están repartidos entre CSS de página y clases Tailwind. Sigue el patrón local del archivo que estés modificando y evita migraciones de estilo no relacionadas con la tarea.
- No edites `dist/` como fuente: se genera con Vite. Mantén los fondos de la aplicación en `src/front/assets/images/backgrounds/`; `docs/design/` se reserva para el SVG de diseño de Figma.
- Ubica pruebas de interfaz y lógica cliente en `src/front/tests/`; las pruebas de servidor/backend van en `src/back/tests/`. Vitest descubre suites en ambas ubicaciones. No inventes pruebas de backend hasta que exista código de backend que probar.

## Validación

Después de cambios de código, ejecuta los comandos pertinentes:

```bash
npm run lint
npm test
npm run build
```

Actualiza `README.md` si cambian capacidades, comandos o estructura. Las decisiones arquitectónicas que afecten cambios futuros deben documentarse como ADR numerados en `docs/adr/`, usando los existentes como formato de referencia.

# ADR-0006: Sintaxis compatible de media queries en el CSS de producción

- **Estado:** Aceptado
- **Fecha:** 2026-12-24

## Contexto

En desarrollo, Vite sirve los media queries escritos en los CSS de la aplicación con sintaxis clásica (`@media (min-width: 761px)`, `@media (max-width: 600px)`). Al compilar con `@tailwindcss/vite` y Lightning CSS usando los objetivos por defecto (`baseline-widely-available`), el CSS de producción reescribe todas las consultas a sintaxis de rangos de Media Queries Level 4 (`@media (width>=761px)`, `@media (width<=600px)`). En navegadores o WebViews que no soportan esa sintaxis, las reglas responsivas se ignoran por completo y los tamaños y posiciones de la interfaz no coinciden con desarrollo, aunque el orden y la cascada de los estilos sean idénticos.

## Decisión

- Fijar `build.cssTarget: ['chrome90', 'firefox88', 'safari14']` en `vite.config.ts` para que Lightning CSS emita los media queries en sintaxis `min-width`/`max-width` (y `not all and (min-width: ...)` para las consultas «menor que»), equivalentes a los servidos en desarrollo y compatibles con navegadores anteriores a la disponibilidad general de los rangos.
- Mantener sin cambios los estilos de la aplicación y la configuración de Tailwind; el ajuste afecta únicamente a la fase de compilación del CSS.

## Consecuencias

- El CSS generado es ligeramente mayor que con los objetivos modernos, pero las reglas responsivas se aplican igual en desarrollo y en producción.
- Al actualizar Vite o Tailwind, conviene verificar que el CSS compilado siga usando la sintaxis clásica si se necesita este nivel de compatibilidad.

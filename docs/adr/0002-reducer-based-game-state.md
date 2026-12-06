# ADR-0002: Gestionar preparación y duelo mediante reducers

- **Estado:** Aceptado
- **Fecha:** 2026-12-06

## Contexto

La preparación de mazos/mano inicial y el duelo contienen múltiples fases y transiciones de reglas. La interfaz necesita actualizarse de forma coherente ante acciones como jugar una carta, preparar ataques, resolver efectos y terminar turno.

## Decisión

Mantener las transiciones de preparación en el reducer de `InitialSelectionPage.tsx` y las transiciones de partida en el reducer de `LocalDuelPage.tsx`. Los componentes despachan acciones y presentan el estado; las reglas no deben duplicarse en los elementos visuales.

## Consecuencias

- Las nuevas acciones de juego deben integrarse en el reducer responsable de esa fase.
- Las actualizaciones de estado deben preservar la inmutabilidad de React.
- Los cambios de reglas deben validarse en todos los modos que comparten el flujo y reflejarse en la interfaz y las pruebas pertinentes.

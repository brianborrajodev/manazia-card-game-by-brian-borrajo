# ADR-0001: Mantener el prototipo como aplicación cliente

- **Estado:** Aceptado
- **Fecha:** 2026-12-06

## Contexto

El prototipo ofrece pantallas de bienvenida, selección de modo, preparación de mazos y duelos locales. No hay servidor de aplicación conectado. La pantalla de login no autentica usuarios y los documentos de `docs/database/` describen una propuesta futura.

## Decisión

Mantener la experiencia jugable actual en el cliente React/TypeScript. No depender de servicios de backend para ejecutar los modos contra IA y PvP local. Presentar autenticación, persistencia de cuentas y multijugador online como capacidades futuras hasta que se implementen realmente.

## Consecuencias

- El juego y sus reglas se ejecutan en el navegador y no tienen autoridad ni sincronización de servidor.
- La propuesta de esquema de datos no implica que existan tablas, migraciones o API activas.
- Una futura implementación online requerirá diseñar e implementar explícitamente backend, persistencia y protocolo de partida.

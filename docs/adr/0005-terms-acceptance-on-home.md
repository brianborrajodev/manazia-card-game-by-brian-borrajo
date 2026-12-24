# ADR-0005: Aceptación de términos y condiciones en la pantalla de inicio

- **Estado:** Aceptado
- **Fecha:** 2026-12-24

## Contexto

El prototipo no usa cookies ni realiza seguimiento, pero al entrar en `/` conviene presentar de forma profesional las condiciones de uso antes de permitir jugar. Mostrar detalles técnicos de almacenamiento en el aviso resultaba confuso e innecesario para el jugador.

## Decisión

- Mostrar un modal bloqueante al entrar en `/` (`src/front/components/TermsAcceptanceModal.tsx`) con **Aceptar** y **Leer términos** (despliega el texto completo). La pantalla de inicio queda marcada como `inert` mientras el modal está abierto, de modo que no se puede navegar ni usar sus botones sin aceptar.
- Guardar la aceptación en `sessionStorage` bajo `manazia-terms-acceptance`, gestionada desde `src/front/utils/termsAcceptance.ts`, y permitir volver a consultar los términos desde el enlace «Términos y condiciones» de la pantalla de inicio.
- No mostrar referencias a cookies ni a almacenamiento del navegador en la interfaz; los ajustes de sonido y los datos de sesión siguen funcionando con normalidad, sin condicionarse al aviso.

## Consecuencias

- La aceptación se solicita de nuevo al abrir una sesión nueva del navegador, coherente con `ADR-0003` y `ADR-0004`.
- Si en el futuro se incorporan cookies o tratamiento de datos personales, será necesaria una decisión arquitectónica nueva y un aviso específico acorde a la normativa aplicable.

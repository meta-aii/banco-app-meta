/**
 * PI-21 (parte 1) — Confirmación previa y manejo de errores.
 * Responsable: Andrés Gómez (líder e integración).
 *
 * Objetivo:
 * Presentar al usuario un resumen claro antes de ejecutar cualquier operación
 * y manejar de forma consistente los errores de validación y de múltiples
 * peticiones.
 *
 * Qué debe hacer este módulo:
 * - Mostrar un diálogo de confirmación con SweetAlert antes de ejecutar la
 *   operación: tipo, monto, cuenta origen, cuenta destino (si aplica).
 * - Permitir cancelar sin modificar datos.
 * - Evitar doble envío deshabilitando el botón mientras se procesa la operación.
 * - Mostrar mensajes de error claros según el código devuelto por core.js
 *   (monto inválido, saldo insuficiente, cuenta bloqueada, error de red,
 *   error multi-petición con rollback, etc.).
 * - Mostrar el resultado exitoso y entregar los datos necesarios a comprobante.js.
 *
 * Reglas:
 * - No debe duplicar reglas de negocio ni llamadas directas a api.js; esas
 *   responsabilidades están en core.js y en los módulos de cada operación.
 * - Debe funcionar igual para PI-18, PI-19 y PI-20.
 *
 * Criterios de aceptación:
 * - Ninguna operación se ejecuta sin confirmación previa.
 * - El usuario no puede enviar dos veces la misma operación por doble clic.
 * - Los errores indican qué pasó y, cuando hubo rollback, que no se descontó dinero.
 */

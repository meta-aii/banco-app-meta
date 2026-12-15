/**
 * PI-21 (parte 2) — Comprobante de operación.
 * Responsable: Andrés Gómez (líder e integración).
 *
 * Objetivo:
 * Generar y mostrar el comprobante de una operación realizada correctamente.
 *
 * Qué debe hacer este módulo:
 * - Recibir del core/confirmación el resultado exitoso de la operación.
 * - Construir el contenido del comprobante con:
 *   - Tipo de operación (depósito, retiro o transferencia).
 *   - Monto.
 *   - Cuenta origen y cuenta destino (enmascaradas o completas según diseño).
 *   - Fecha y hora de la operación.
 *   - Referencia única de la operación.
 *   - Saldo resultante si está disponible.
 * - Renderizar el comprobante en un modal/vista consistente con el diseño de la app.
 * - Ofrecer una acción para cerrar y, si se define en el equipo, imprimir o
 *   descargar el comprobante.
 *
 * Reglas:
 * - No debe hacer peticiones a api.js ni recalcular saldos.
 * - Solo debe mostrarse cuando la operación fue confirmada como exitosa.
 * - Debe escapar correctamente cualquier dato dinámico antes de insertarlo en HTML.
 *
 * Criterios de aceptación:
 * - Todo movimiento exitoso (depósito, retiro o transferencia) genera un
 *   comprobante con los datos correctos.
 * - El comprobante muestra la misma referencia registrada en los movimientos.
 * - El usuario puede cerrarlo y continuar navegando sin errores.
 */

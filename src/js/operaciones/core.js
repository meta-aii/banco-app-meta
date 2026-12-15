/**
 * Core común de operaciones (base compartida, no pertenece a un ticket).
 * Responsable: Andrés Gómez (líder e integración).
 *
 * Objetivo:
 * Centralizar el contrato y la lógica común que usan todos los tipos de operación
 * (depósito, retiro, transferencia entre cuentas propias y transferencia a terceros).
 *
 * Responsabilidades:
 * - Definir la forma de la solicitud y del resultado de una operación.
 * - Validar reglas compartidas: monto válido, cuenta activa, saldo suficiente,
 *   cuenta origen/destino y usuario autenticado.
 * - Ejecutar las actualizaciones de saldo y el registro de movimientos mediante api.js.
 * - Implementar compensación/rollback cuando una operación requiere varias peticiones
 *   y una de ellas falla, ya que JSON Server no maneja transacciones atómicas.
 * - Generar una referencia única por operación para trazabilidad y comprobante.
 * - Devolver errores con código y mensaje entendible para la UI.
 *
 * Contrato sugerido:
 * Entrada:
 * {
 *   tipo: "deposit" | "withdrawal" | "transfer_own" | "transfer_third",
 *   sourceAccountId,
 *   destinationAccountId?,
 *   destinationAccountNumber?,
 *   amount
 * }
 *
 * Resultado exitoso:
 * {
 *   ok: true,
 *   referencia,
 *   operacion: { ...datos para el comprobante... }
 * }
 *
 * Resultado fallido:
 * {
 *   ok: false,
 *   codigo: "SALDO_INSUFICIENTE" | "CUENTA_BLOQUEADA" | "ERROR_MULTI_PETICION" | ...,
 *   mensaje,
 *   rollback: true | false
 * }
 *
 * Reglas:
 * - Este archivo no debe manipular el DOM ni mostrar alertas de SweetAlert.
 * - Los módulos de cada tarea deben consumir estas funciones y no duplicar la lógica común.
 * - Cualquier cambio en el contrato debe comunicarse al equipo antes de integrar.
 */

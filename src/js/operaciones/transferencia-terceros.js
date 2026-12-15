/**
 * PI-20 — Implementar Transferencia a terceros.
 * Responsable: Alejandro.
 *
 * Objetivo:
 * Permitir enviar dinero desde una cuenta del usuario a una cuenta destino
 * identificada por su número de cuenta (terceros).
 *
 * Qué debe hacer este módulo:
 * - Exponer la lógica específica de transferencia a terceros.
 * - Buscar la cuenta destino por número usando getAccountByNumber de api.js.
 * - Validar que la cuenta destino exista, esté permitida y no sea la misma
 *   cuenta origen.
 * - Validar cuenta origen activa, saldo suficiente y monto mayor que cero.
 * - Descontar el monto de la cuenta origen y sumarlo a la cuenta destino.
 * - Registrar "transfer_out" en origen y "transfer_in" en destino con la
 *   referencia de operación y el número de cuenta destino en targetAccount.
 * - Ejecutar rollback si falla una petición intermedia (apoyarse en core.js).
 *
 * Criterios de aceptación:
 * - Se valida y muestra un error si la cuenta destino no existe o no se puede usar.
 * - No se permite transferir a la misma cuenta origen.
 * - Ambos saldos y ambos movimientos quedan actualizados correctamente.
 * - Si una petición falla, no queda dinero descontado sin acreditar.
 */

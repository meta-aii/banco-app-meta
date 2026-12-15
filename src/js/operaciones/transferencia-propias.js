/**
 * PI-19 — Implementar Transferencia entre cuentas propias.
 * Responsable: Felipe Gonzales.
 *
 * Objetivo:
 * Permitir mover dinero entre dos cuentas que pertenecen al mismo usuario,
 * actualizando ambos saldos y registrando los movimientos de salida y entrada.
 *
 * Qué debe hacer este módulo:
 * - Exponer la lógica específica de transferencia entre cuentas propias.
 * - Validar que la cuenta origen y la cuenta destino pertenezcan al usuario y
 *   que sean cuentas diferentes.
 * - Validar estado de las cuentas, saldo suficiente y monto válido usando las
 *   reglas compartidas de core.js/accountStatus.js.
 * - Descontar el monto de la cuenta origen y sumarlo a la cuenta destino.
 * - Registrar dos movimientos: "transfer_out" en origen y "transfer_in" en destino,
 *   ambos con la misma fecha/referencia de operación.
 * - Si falla cualquiera de las peticiones después de haber modificado una cuenta,
 *   ejecutar la compensación/rollback definida en core.js.
 *
 * Criterios de aceptación:
 * - No se permite transferir a la misma cuenta ni a una cuenta ajena.
 * - Ambos saldos quedan correctos o ninguno cambia (rollback).
 * - Se crean los dos movimientos relacionados con la transferencia.
 * - Los errores se reportan de forma clara al usuario.
 */

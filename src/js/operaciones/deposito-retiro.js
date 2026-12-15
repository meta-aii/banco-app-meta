/**
 * PI-18 — Implementar Depósito y Retiro en cuentas propias.
 * Responsable: Juan Esteban.
 *
 * Objetivo:
 * Permitir que el usuario deposite dinero en una de sus cuentas o retire dinero
 * de ella, actualizando el saldo y registrando el movimiento correspondiente.
 *
 * Qué debe hacer este módulo:
 * - Exponer la lógica específica de depósito y retiro para que la página de
 *   operaciones la ejecute según el tipo seleccionado.
 * - Para depósito: aumentar el saldo de la cuenta y crear un movimiento
 *   type: "deposit".
 * - Para retiro: validar saldo suficiente, disminuir el saldo y crear un
 *   movimiento type: "withdrawal".
 * - Usar las funciones compartidas de core.js y las llamadas de api.js
 *   (updateAccount, createTransaction, etc.).
 * - Informar errores de validación o de API con un código/mensaje claro.
 *
 * Validaciones mínimas:
 * - La cuenta debe pertenecer al usuario autenticado.
 * - La cuenta debe estar activa (usar las reglas de accountStatus.js).
 * - El monto debe ser numérico y mayor que cero.
 * - En retiro, el monto no puede superar el saldo disponible.
 *
 * Criterios de aceptación:
 * - El saldo se actualiza correctamente en la base de datos.
 * - Se crea exactamente un movimiento por operación con fecha, monto y
 *   balanceAfter correctos.
 * - El dashboard y el historial reflejan la operación.
 * - Si falla la petición, el usuario recibe un error y no queda información corrupta.
 */

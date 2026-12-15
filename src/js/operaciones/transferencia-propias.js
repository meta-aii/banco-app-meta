import {
  createTransaction,
  getAccountsByUser,
  updateAccount,
} from "../api.js";
import { ensureTransferAllowed } from "../accountStatus.js";
import { API_URL } from "../config.js";

const ERROR_MESSAGES = {
  USUARIO_REQUERIDO: "No se pudo identificar al usuario autenticado.",
  CUENTA_ORIGEN_REQUERIDA: "Selecciona la cuenta de origen.",
  CUENTA_DESTINO_REQUERIDA: "Selecciona la cuenta destino.",
  CUENTAS_DIFERENTES: "La cuenta destino debe ser diferente a la cuenta origen.",
  CUENTA_AJENA: "La cuenta destino debe pertenecer al mismo usuario.",
  CUENTA_BLOQUEADA: "Una de las cuentas está bloqueada y no puede operar.",
  CUENTA_INACTIVA: "Ambas cuentas deben estar en estado activo.",
  MONTO_INVALIDO: "Ingresa un monto mayor que cero.",
  SALDO_INSUFICIENTE: "El monto supera el saldo disponible de la cuenta origen.",
  ERROR_CARGA_CUENTAS: "No pudimos consultar tus cuentas. Inténtalo nuevamente.",
  ERROR_MULTI_PETICION:
    "No se pudo completar la transferencia. Los saldos y movimientos fueron revertidos.",
};

function failure(codigo, extra = {}) {
  return {
    ok: false,
    codigo,
    mensaje: ERROR_MESSAGES[codigo] ?? "No se pudo completar la transferencia.",
    rollback: false,
    ...extra,
  };
}

function normalizeId(value) {
  return String(value ?? "").trim();
}

function parseAmount(value) {
  const amount = Math.round(Number(value));
  return Number.isFinite(amount) && amount > 0 ? amount : NaN;
}

function createReference() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `OWN-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function deleteTransaction(transactionId) {
  const res = await fetch(`${API_URL}/transactions/${transactionId}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("No se pudo eliminar el movimiento");
}

function buildTransaction({
  account,
  targetAccount,
  amount,
  balanceAfter,
  date,
  reference,
  type,
  description,
}) {
  return {
    accountId: account.id,
    type,
    amount,
    description,
    targetAccount: targetAccount.number,
    balanceAfter,
    date,
    reference,
  };
}

async function rollback({
  sourceAccount,
  destinationAccount,
  sourceBalance,
  destinationBalance,
  sourceUpdated,
  destinationUpdated,
  createdTransactions,
}) {
  const rollbackOperations = [];

  if (sourceUpdated) {
    rollbackOperations.push(
      updateAccount(sourceAccount.id, { balance: sourceBalance }),
    );
  }

  if (destinationUpdated) {
    rollbackOperations.push(
      updateAccount(destinationAccount.id, { balance: destinationBalance }),
    );
  }

  for (const transaction of createdTransactions) {
    rollbackOperations.push(deleteTransaction(transaction.id));
  }

  const results = await Promise.allSettled(rollbackOperations);
  return results.every((result) => result.status === "fulfilled");
}

/**
 * Ejecuta una transferencia entre dos cuentas del mismo usuario.
 *
 * @param {{
 *   userId: string | number,
 *   sourceAccountId: string | number,
 *   destinationAccountId: string | number,
 *   amount: number | string
 * }} request
 * @returns {Promise<{
 *   ok: boolean,
 *   codigo?: string,
 *   mensaje?: string,
 *   rollback?: boolean,
 *   referencia?: string,
 *   operacion?: object
 * }>}
 */
export async function executeOwnTransfer(request = {}) {
  const userId = normalizeId(request.userId);
  const sourceAccountId = normalizeId(request.sourceAccountId);
  const destinationAccountId = normalizeId(request.destinationAccountId);
  const amount = parseAmount(request.amount);

  if (!userId) return failure("USUARIO_REQUERIDO");
  if (!sourceAccountId) return failure("CUENTA_ORIGEN_REQUERIDA");
  if (!destinationAccountId) return failure("CUENTA_DESTINO_REQUERIDA");
  if (sourceAccountId === destinationAccountId) {
    return failure("CUENTAS_DIFERENTES");
  }
  if (!Number.isFinite(amount)) return failure("MONTO_INVALIDO");

  let accounts;
  try {
    const response = await getAccountsByUser(userId);
    accounts = Array.isArray(response) ? response : [];
  } catch (error) {
    console.error("Error al cargar cuentas para transferencia propia:", error);
    return failure("ERROR_CARGA_CUENTAS");
  }

  const sourceAccount = accounts.find(
    (account) => normalizeId(account.id) === sourceAccountId,
  );
  const destinationAccount = accounts.find(
    (account) => normalizeId(account.id) === destinationAccountId,
  );

  if (!sourceAccount || !destinationAccount) {
    return failure("CUENTA_AJENA");
  }

  if (!(await ensureTransferAllowed(sourceAccount, destinationAccount))) {
    return failure("CUENTA_BLOQUEADA");
  }

  const sourceIsActive =
    String(sourceAccount.status ?? "").trim().toLowerCase() === "active";
  const destinationIsActive =
    String(destinationAccount.status ?? "").trim().toLowerCase() === "active";

  if (!sourceIsActive || !destinationIsActive) {
    return failure("CUENTA_INACTIVA");
  }

  const sourceBalance = Number(sourceAccount.balance ?? 0);
  const destinationBalance = Number(destinationAccount.balance ?? 0);

  if (amount > sourceBalance) {
    return failure("SALDO_INSUFICIENTE");
  }

  const date = new Date().toISOString();
  const reference = createReference();
  const sourceBalanceAfter = sourceBalance - amount;
  const destinationBalanceAfter = destinationBalance + amount;
  const sourceLastFour = String(sourceAccount.number ?? "")
    .replace(/\D/g, "")
    .slice(-4);
  const destinationLastFour = String(destinationAccount.number ?? "")
    .replace(/\D/g, "")
    .slice(-4);
  const createdTransactions = [];
  let sourceUpdated = false;
  let destinationUpdated = false;

  try {
    await updateAccount(sourceAccount.id, { balance: sourceBalanceAfter });
    sourceUpdated = true;

    await updateAccount(destinationAccount.id, {
      balance: destinationBalanceAfter,
    });
    destinationUpdated = true;

    const sourceTransaction = await createTransaction(
      buildTransaction({
        account: sourceAccount,
        targetAccount: destinationAccount,
        amount,
        balanceAfter: sourceBalanceAfter,
        date,
        reference,
        type: "transfer_out",
        description: `Transferencia enviada a cuenta •••• ${destinationLastFour}`,
      }),
    );
    createdTransactions.push(sourceTransaction);

    const destinationTransaction = await createTransaction(
      buildTransaction({
        account: destinationAccount,
        targetAccount: sourceAccount,
        amount,
        balanceAfter: destinationBalanceAfter,
        date,
        reference,
        type: "transfer_in",
        description: `Transferencia recibida de cuenta •••• ${sourceLastFour}`,
      }),
    );
    createdTransactions.push(destinationTransaction);

    return {
      ok: true,
      referencia: reference,
      operacion: {
        tipo: "transfer_own",
        monto: amount,
        fecha: date,
        referencia: reference,
        cuentaOrigen: {
          id: sourceAccount.id,
          numero: sourceAccount.number,
          saldoAnterior: sourceBalance,
          saldoResultante: sourceBalanceAfter,
        },
        cuentaDestino: {
          id: destinationAccount.id,
          numero: destinationAccount.number,
          saldoAnterior: destinationBalance,
          saldoResultante: destinationBalanceAfter,
        },
      },
    };
  } catch (error) {
    console.error("Error en transferencia entre cuentas propias:", error);
    const rollbackCompleted = await rollback({
      sourceAccount,
      destinationAccount,
      sourceBalance,
      destinationBalance,
      sourceUpdated,
      destinationUpdated,
      createdTransactions,
    });

    return failure("ERROR_MULTI_PETICION", {
      rollback: rollbackCompleted,
      mensaje: rollbackCompleted
        ? ERROR_MESSAGES.ERROR_MULTI_PETICION
        : "No se pudo completar la transferencia y la compensación falló. Contacta a soporte.",
    });
  }
}

export const transferirEntreCuentasPropias = executeOwnTransfer;

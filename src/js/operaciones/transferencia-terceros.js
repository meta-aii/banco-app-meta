import {
  createTransaction,
  getAccountByNumber,
  getAccountsByUser,
  updateAccount,
} from "../api.js";
import { API_URL } from "../config.js";
import { isAccountBlocked } from "../accountStatus.js";

function failure(codigo, mensaje, rollback = false) {
  return { ok: false, codigo, mensaje, rollback };
}

function createReference() {
  const random =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
      : Math.random().toString(36).slice(2, 14);

  return `TRF-${Date.now()}-${random}`;
}

async function restoreAccount(accountId, originalBalance) {
  try {
    await updateAccount(accountId, { balance: originalBalance });
    return true;
  } catch (error) {
    console.error("No se pudo revertir el saldo de la cuenta:", accountId, error);
    return false;
  }
}

async function restoreTransaction(transactionId) {
  try {
    const res = await fetch(`${API_URL}/transactions/${transactionId}`, {
      method: "DELETE",
    });
    if (!res.ok) throw new Error("No se pudo eliminar el movimiento");
    return true;
  } catch (error) {
    console.error("No se pudo revertir el movimiento:", transactionId, error);
    return false;
  }
}

async function rollbackOperation({
  origin,
  destination,
  originBalance,
  destinationBalance,
  originUpdated,
  destinationUpdated,
  createdTransactions,
}) {
  const results = [];

  for (const transaction of [...createdTransactions].reverse()) {
    if (transaction?.id) {
      results.push(await restoreTransaction(transaction.id));
    }
  }

  if (destinationUpdated) {
    results.push(await restoreAccount(destination.id, destinationBalance));
  }
  if (originUpdated) {
    results.push(await restoreAccount(origin.id, originBalance));
  }

  return results.every(Boolean);
}

/**
 * Ejecuta una transferencia a una cuenta que pertenece a otro usuario.
 *
 * Admite el contrato sugerido por core.js o una llamada con argumentos:
 * executeThirdPartyTransfer(sourceAccount, destinationNumber, amount, userId)
 */
export async function executeThirdPartyTransfer(input, destinationNumber, amount, userId) {
  const isPayload =
    input &&
    typeof input === "object" &&
    !Array.isArray(input) &&
    (
      "amount" in input ||
      "sourceAccount" in input ||
      "sourceAccountId" in input ||
      "destinationAccountNumber" in input ||
      "destinationNumber" in input
    );
  const payload =
    isPayload
      ? input
      : {
          sourceAccount: input,
          destinationAccountNumber: destinationNumber,
          amount,
          userId,
        };

  const sourceAccountId =
    payload.sourceAccountId ?? payload.sourceAccount?.id ?? payload.originAccountId;
  const requestedUserId = payload.userId ?? payload.user?.id;
  const normalizedAmount = Math.round(Number(payload.amount));
  const destinationNumberValue = String(
    payload.destinationAccountNumber ??
      payload.destinationAccountNumberValue ??
      payload.destinationNumber ??
      "",
  ).replace(/\D/g, "");

  if (!Number.isFinite(normalizedAmount) || normalizedAmount <= 0) {
    return failure("MONTO_INVALIDO", "Ingresa un monto mayor que cero.");
  }

  if (!destinationNumberValue) {
    return failure("CUENTA_DESTINO_REQUERIDA", "Ingresa el número de la cuenta destino.");
  }

  if (!requestedUserId && !payload.sourceAccount) {
    return failure("USUARIO_NO_AUTENTICADO", "Debes iniciar sesión para realizar la operación.");
  }

  let origin = payload.sourceAccount ?? null;

  try {
    if (!origin && requestedUserId) {
      const accounts = await getAccountsByUser(requestedUserId);
      origin =
        (Array.isArray(accounts) ? accounts : []).find(
          (account) => String(account.id) === String(sourceAccountId),
        ) ?? null;
    }

    if (!origin) {
      return failure("CUENTA_ORIGEN_NO_ENCONTRADA", "No encontramos la cuenta origen.");
    }

    if (
      requestedUserId &&
      String(origin.userId) !== String(requestedUserId)
    ) {
      return failure("CUENTA_ORIGEN_NO_PERTENECE_USUARIO", "La cuenta origen no pertenece al usuario.");
    }

    if (isAccountBlocked(origin)) {
      return failure("CUENTA_BLOQUEADA", "Esta cuenta está bloqueada y no puede realizar transferencias.");
    }

    const originBalance = Number(origin.balance ?? 0);
    if (normalizedAmount > originBalance) {
      return failure("SALDO_INSUFICIENTE", "El monto supera el saldo disponible de la cuenta.");
    }

    const destination = await getAccountByNumber(destinationNumberValue);
    if (!destination) {
      return failure("CUENTA_DESTINO_NO_EXISTE", "No encontramos una cuenta con ese número.");
    }

    if (String(destination.id) === String(origin.id)) {
      return failure("MISMA_CUENTA", "La cuenta destino debe ser diferente a la cuenta origen.");
    }

    if (isAccountBlocked(destination)) {
      return failure("CUENTA_BLOQUEADA", "La cuenta de destino está bloqueada y no puede recibir transferencias.");
    }

    const destinationBalance = Number(destination.balance ?? 0);
    const reference = createReference();
    const date = new Date().toISOString();
    const originLast4 = String(origin.number ?? "").replace(/\D/g, "").slice(-4) || "••••";
    const destinationLast4 =
      String(destination.number ?? "").replace(/\D/g, "").slice(-4) || "••••";

    const originUpdatedBalance = originBalance - normalizedAmount;
    const destinationUpdatedBalance = destinationBalance + normalizedAmount;
    let originUpdated = false;
    let destinationUpdated = false;
    const createdTransactions = [];

    try {
      await updateAccount(origin.id, { balance: originUpdatedBalance });
      originUpdated = true;

      await updateAccount(destination.id, { balance: destinationUpdatedBalance });
      destinationUpdated = true;

      const originTransaction = await createTransaction({
        accountId: origin.id,
        type: "transfer_out",
        amount: normalizedAmount,
        description: `Transferencia enviada a cuenta •••• ${destinationLast4}`,
        targetAccount: destination.number,
        balanceAfter: originUpdatedBalance,
        date,
        reference,
      });
      if (originTransaction) createdTransactions.push(originTransaction);

      const destinationTransaction = await createTransaction({
        accountId: destination.id,
        type: "transfer_in",
        amount: normalizedAmount,
        description: `Transferencia recibida de cuenta •••• ${originLast4}`,
        targetAccount: origin.number,
        balanceAfter: destinationUpdatedBalance,
        date,
        reference,
      });
      if (destinationTransaction) createdTransactions.push(destinationTransaction);
    } catch (error) {
      const rollbackCompleted = await rollbackOperation({
        origin,
        destination,
        originBalance,
        destinationBalance,
        originUpdated,
        destinationUpdated,
        createdTransactions,
      });

      console.error("Error al completar la transferencia a terceros:", error);
      return failure(
        "ERROR_MULTI_PETICION",
        rollbackCompleted
          ? "No se pudo completar la transferencia. Los saldos fueron restaurados."
          : "No se pudo completar la transferencia y la compensación falló. Contacta a soporte.",
        rollbackCompleted,
      );
    }

    return {
      ok: true,
      referencia: reference,
      operacion: {
        tipo: "transfer_third",
        sourceAccountId: origin.id,
        destinationAccountId: destination.id,
        sourceAccountNumber: origin.number,
        destinationAccountNumber: destination.number,
        amount: normalizedAmount,
        date,
        originBalanceAfter: originUpdatedBalance,
        destinationBalanceAfter: destinationUpdatedBalance,
      },
    };
  } catch (error) {
    console.error("Error de validación o consulta en la transferencia:", error);
    return failure(
      "ERROR_RED",
      "No pudimos consultar o actualizar las cuentas. Inténtalo nuevamente.",
      false,
    );
  }
}

export const transferToThirdParty = executeThirdPartyTransfer;
export const transferThirdParty = executeThirdPartyTransfer;
export default executeThirdPartyTransfer;

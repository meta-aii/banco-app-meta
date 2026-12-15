import { createTransaction, updateAccount } from "../api.js";
import { ensureAccountActive } from "../accountStatus.js";
import { createOperationReference, isNetworkError } from "./core.js";

export function parseDepositWithdrawalAmount(rawAmount) {
  if (typeof rawAmount === "string" && rawAmount.trim() === "") {
    throw { codigo: "MONTO_INVALIDO", mensaje: "Ingresa un monto mayor que cero." };
  }

  const amount = Number(rawAmount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw { codigo: "MONTO_INVALIDO", mensaje: "Ingresa un monto mayor que cero." };
  }

  return amount;
}

export function validateDepositWithdrawalRequest({
  tipo,
  account,
  authenticatedUserId,
  rawAmount,
}) {
  if (tipo !== "deposit" && tipo !== "withdrawal") {
    throw { codigo: "OPERACION_INVALIDA", mensaje: "Tipo de operación no válido." };
  }

  if (!account || String(account.userId) !== String(authenticatedUserId)) {
    throw {
      codigo: "CUENTA_NO_PERTENECE_USUARIO",
      mensaje: "La cuenta seleccionada no pertenece al usuario autenticado.",
    };
  }

  const amount = parseDepositWithdrawalAmount(rawAmount);
  const balance = Number(account.balance ?? 0);

  if (tipo === "withdrawal" && amount > balance) {
    throw {
      codigo: "SALDO_INSUFICIENTE",
      mensaje: "El monto supera el saldo disponible de la cuenta.",
    };
  }

  return amount;
}

export async function executeDepositOrWithdrawal({
  tipo,
  account,
  authenticatedUserId,
  rawAmount,
  reference,
  date,
}) {
  let amount;

  try {
    amount = validateDepositWithdrawalRequest({
      tipo,
      account,
      authenticatedUserId,
      rawAmount,
    });
  } catch (error) {
    return {
      ok: false,
      codigo: error?.codigo ?? "MONTO_INVALIDO",
      mensaje: error?.mensaje ?? "Ingresa un monto válido.",
      rollback: false,
    };
  }

  if (!(await ensureAccountActive(account, tipo))) {
    return {
      ok: false,
      codigo: "CUENTA_BLOQUEADA",
      mensaje: "La cuenta está bloqueada y no puede realizar esta operación.",
      rollback: false,
    };
  }

  const originalBalance = Number(account.balance ?? 0);
  const newBalance =
    tipo === "deposit" ? originalBalance + amount : originalBalance - amount;
  const operationDate = date ?? new Date().toISOString();
  const operationReference =
    reference ?? createOperationReference(new Date(operationDate));
  const lastFour = String(account.number ?? "").replace(/\D/g, "").slice(-4);
  let accountUpdated = false;

  try {
    await updateAccount(account.id, { balance: newBalance });
    accountUpdated = true;

    await createTransaction({
      accountId: account.id,
      type: tipo,
      amount,
      description:
        tipo === "deposit"
          ? `Depósito en cuenta •••• ${lastFour}`
          : `Retiro de cuenta •••• ${lastFour}`,
      targetAccount: null,
      balanceAfter: newBalance,
      date: operationDate,
      reference: operationReference,
    });
  } catch (error) {
    console.error("Error al ejecutar depósito o retiro:", error);

    if (!accountUpdated) {
      const networkError = isNetworkError(error);
      return {
        ok: false,
        codigo: networkError ? "ERROR_RED" : "ERROR_SERVIDOR",
        mensaje: networkError
          ? "No pudimos conectar con el servidor de datos. Verifica que JSON Server esté activo e inténtalo nuevamente."
          : "El servidor de datos no pudo completar la operación. Inténtalo nuevamente.",
        rollback: false,
      };
    }

    try {
      await updateAccount(account.id, { balance: originalBalance });
    } catch (rollbackError) {
      console.error(
        "No se pudo revertir el saldo de la cuenta:",
        rollbackError,
      );
      return {
        ok: false,
        codigo: "ERROR_MULTI_PETICION",
        mensaje:
          "La operación no pudo completarse y el saldo no pudo restaurarse.",
        rollback: false,
      };
    }

    return {
      ok: false,
      codigo: "ERROR_MULTI_PETICION",
      mensaje: "La operación no pudo registrarse. El saldo fue restaurado.",
      rollback: true,
    };
  }

  return {
    ok: true,
    referencia: operationReference,
    fecha: operationDate,
    monto: amount,
    balanceAfter: newBalance,
  };
}

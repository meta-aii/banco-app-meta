import { createTransaction, updateAccount } from "../api.js";
import { ensureAccountActive } from "../accountStatus.js";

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
}) {
  const amount = validateDepositWithdrawalRequest({
    tipo,
    account,
    authenticatedUserId,
    rawAmount,
  });

  if (!(await ensureAccountActive(account, tipo))) {
    return { ok: false, codigo: "CUENTA_BLOQUEADA" };
  }

  const originalBalance = Number(account.balance ?? 0);
  const newBalance =
    tipo === "deposit" ? originalBalance + amount : originalBalance - amount;

  await updateAccount(account.id, { balance: newBalance });

  try {
    await createTransaction({
      accountId: account.id,
      type: tipo,
      amount,
      description:
        tipo === "deposit"
          ? `Depósito en cuenta •••• ${String(account.number ?? "").replace(/\D/g, "").slice(-4)}`
          : `Retiro de cuenta •••• ${String(account.number ?? "").replace(/\D/g, "").slice(-4)}`,
      targetAccount: null,
      balanceAfter: newBalance,
      date: new Date().toISOString(),
    });
  } catch (error) {
    try {
      await updateAccount(account.id, { balance: originalBalance });
    } catch {
      throw {
        codigo: "ERROR_MULTI_PETICION",
        mensaje: "La operación no pudo completarse y el saldo no pudo restaurarse.",
        rollback: false,
      };
    }

    throw {
      codigo: "ERROR_MULTI_PETICION",
      mensaje: "La operación no pudo registrarse. El saldo fue restaurado.",
      rollback: true,
    };
  }

  return {
    ok: true,
    balanceAfter: newBalance,
  };
}

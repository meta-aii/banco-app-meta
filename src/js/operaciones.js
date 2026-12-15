import Swal from "sweetalert2";
import { getAccountByNumber, getAccountsByUser } from "./api.js";
import { ensureAccountActive, ensureTransferAllowed } from "./accountStatus.js";
import { user } from "./layout.js";
import {
  confirmOperation,
  formatOperationAmount,
  setButtonBusy,
  showOperationError,
} from "./operaciones/confirmacion.js";
import { createOperationReference } from "./operaciones/core.js";
import { showOperationReceipt } from "./operaciones/comprobante.js";
import { executeThirdPartyTransfer } from "./operaciones/transferencia-terceros.js";
import { executeOwnTransfer } from "./operaciones/transferencia-propias.js";
import {
  executeDepositOrWithdrawal,
  validateDepositWithdrawalRequest,
} from "./operaciones/deposito-retiro.js";

const OPERATIONS = {
  transferencia: {
    key: "transferencia",
    title: "Transferir",
    subtitle: "Envía dinero a otra cuenta BigBank.",
    apiType: "transfer",
    accountLabel: "Cuenta origen",
  },
  deposito: {
    key: "deposito",
    title: "Depositar",
    subtitle: "Agrega dinero a una de tus cuentas.",
    apiType: "deposit",
    accountLabel: "Cuenta destino",
  },
  retiro: {
    key: "retiro",
    title: "Retirar",
    subtitle: "Retira dinero de una de tus cuentas.",
    apiType: "withdrawal",
    accountLabel: "Cuenta origen",
  },
};

const KEY_ALIASES = {
  transferencia: "transferencia",
  transfer: "transferencia",
  deposito: "deposito",
  deposit: "deposito",
  retiro: "retiro",
  withdraw: "retiro",
  withdrawal: "retiro",
};

const ACCOUNT_TYPE_LABELS = {
  savings: "Ahorros",
  current: "Corriente",
  checking: "Corriente",
};

const titleEl = document.getElementById("operation-title");
const subtitleEl = document.getElementById("operation-subtitle");
const formEl = document.getElementById("operation-form");
const originAccountEl = document.getElementById("origin-account");
const originAccountLabelEl = document.getElementById("origin-account-label");
const originAccountHintEl = document.getElementById("origin-account-hint");
const destinationGroupEl = document.getElementById("destination-group");
const destinationAccountEl = document.getElementById("destination-account");
const amountEl = document.getElementById("amount");
const errorEl = document.getElementById("operation-error");
const submitButton = document.getElementById("operation-submit");

const requestedKey =
  new URLSearchParams(window.location.search).get("tipo") ?? "";
const operation = OPERATIONS[KEY_ALIASES[requestedKey] ?? "transferencia"];
const isTransfer = operation.key === "transferencia";

let accounts = [];

function getTypeLabel(type) {
  return (
    ACCOUNT_TYPE_LABELS[String(type ?? "").trim().toLowerCase()] ?? "Cuenta"
  );
}

function getLastFour(account) {
  return String(account?.number ?? "").replace(/\D/g, "").slice(-4) || "••••";
}

function getAccountLabel(account) {
  return `${getTypeLabel(account?.type)} •••• ${getLastFour(account)}`;
}

function showError(message) {
  errorEl.textContent = message;
  errorEl.classList.toggle("hidden", !message);
}

function clearError() {
  showError("");
}

function updateAccountHint() {
  const account = accounts.find(
    (item) => String(item.id) === String(originAccountEl.value),
  );

  if (!account) {
    originAccountHintEl.textContent = "";
    return;
  }

  const status = String(account.status ?? "active").toLowerCase();
  const statusLabel =
    status === "active"
      ? "Activa"
      : status === "blocked"
        ? "Bloqueada"
        : status;

  originAccountHintEl.textContent = `Saldo disponible: ${formatOperationAmount(
    account.balance,
  )} · ${statusLabel}`;
}

function configurePage() {
  titleEl.textContent = operation.title;
  subtitleEl.textContent = operation.subtitle;
  submitButton.textContent = operation.title;
  originAccountLabelEl.textContent = operation.accountLabel;
  document.title = `${operation.title} | BigBank`;

  destinationGroupEl.classList.toggle("hidden", !isTransfer);
  destinationAccountEl.disabled = !isTransfer;
  destinationAccountEl.required = isTransfer;
}

function renderAccounts(preferredId = originAccountEl.value) {
  originAccountEl.replaceChildren();

  if (!accounts.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "No tienes cuentas disponibles";
    originAccountEl.appendChild(option);
    originAccountEl.disabled = true;
    submitButton.disabled = true;
    showError("No encontramos cuentas asociadas a tu usuario.");
    return;
  }

  for (const account of accounts) {
    const option = document.createElement("option");
    option.value = account.id;
    option.textContent = `${getAccountLabel(account)} — ${formatOperationAmount(
      account.balance,
    )}`;
    originAccountEl.appendChild(option);
  }

  const hasPreferred = accounts.some(
    (account) => String(account.id) === String(preferredId),
  );
  originAccountEl.value = hasPreferred ? preferredId : accounts[0].id;
  updateAccountHint();
}

function parseAmount() {
  const amount = Math.round(Number(amountEl.value));
  return Number.isFinite(amount) && amount > 0 ? amount : NaN;
}

function createOperationError(result) {
  const error = new Error(
    result?.mensaje ??
      result?.message ??
      "No se pudo completar la operación. Inténtalo nuevamente.",
  );
  error.code = result?.codigo ?? result?.code ?? "ERROR_SERVIDOR";
  error.rollback = Boolean(result?.rollback);
  return error;
}

function applyBalanceUpdates(balances = {}) {
  let changed = false;

  const nextAccounts = accounts.map((account) => {
    const key = String(account.id);

    if (!Object.prototype.hasOwnProperty.call(balances, key)) {
      return account;
    }

    const nextBalance = Number(balances[key]);
    if (!Number.isFinite(nextBalance)) return account;

    changed = true;
    return { ...account, balance: nextBalance };
  });

  if (!changed) return;

  const selectedId = originAccountEl.value;
  accounts = nextAccounts;
  renderAccounts(selectedId);
}

async function runOperation(account, amount, destination) {
  const now = new Date();
  const date = now.toISOString();
  const sourceAccountLabel = getAccountLabel(account);
  const originBalance = Number(account.balance ?? 0);

  if (isTransfer) {
    const destinationBelongsToUser =
      String(destination.userId) === String(user.id);

    const result = destinationBelongsToUser
      ? await executeOwnTransfer({
          userId: user.id,
          sourceAccountId: account.id,
          destinationAccountId: destination.id,
          amount,
        })
      : await executeThirdPartyTransfer({
          sourceAccount: account,
          destinationAccountNumber: destination.number,
          amount,
          userId: user.id,
        });

    if (!result?.ok) throw createOperationError(result);

    const operationData = result.operacion ?? {};
    const destinationAccountLabel = getAccountLabel(destination);
    const originBalanceAfter = destinationBelongsToUser
      ? operationData.cuentaOrigen?.saldoResultante
      : operationData.originBalanceAfter;
    const destinationBalanceAfter = destinationBelongsToUser
      ? operationData.cuentaDestino?.saldoResultante
      : operationData.destinationBalanceAfter;
    const hasDestinationBalance = Number.isFinite(
      Number(destinationBalanceAfter),
    );

    const balances = {
      [String(account.id)]: originBalanceAfter,
      ...(destinationBelongsToUser
        ? { [String(destination.id)]: destinationBalanceAfter }
        : {}),
    };

    return {
      reference:
        result.referencia ??
        operationData.referencia ??
        createOperationReference(now),
      date: operationData.fecha ?? operationData.date ?? date,
      operationLabel: operation.title,
      amount: Number(operationData.monto ?? operationData.amount ?? amount),
      sourceAccountLabel,
      sourceLabel: operation.accountLabel,
      destinationAccountLabel,
      destinationLabel: "Cuenta destino",
      resultingBalance: Number(originBalanceAfter),
      balances,
      details: hasDestinationBalance
        ? [
            {
              label: "Saldo destino",
              value: formatOperationAmount(destinationBalanceAfter),
            },
          ]
        : [],
    };
  }

  const reference = createOperationReference(now);
  const isDeposit = operation.key === "deposito";
  const result = await executeDepositOrWithdrawal({
    tipo: isDeposit ? "deposit" : "withdrawal",
    account,
    authenticatedUserId: user.id,
    rawAmount: amount,
    reference,
    date,
  });

  if (!result?.ok) throw createOperationError(result);

  const newBalance = Number(
    result.balanceAfter ??
      (isDeposit ? originBalance + amount : originBalance - amount),
  );

  return {
    reference: result.referencia ?? reference,
    date: result.fecha ?? date,
    operationLabel: operation.title,
    amount: Number(result.monto ?? amount),
    sourceAccountLabel,
    sourceLabel: operation.accountLabel,
    destinationAccountLabel: "",
    destinationLabel: "Cuenta destino",
    resultingBalance: newBalance,
    balances: { [String(account.id)]: newBalance },
    details: [],
  };
}

async function handleSubmit(event) {
  event.preventDefault();
  clearError();

  const account = accounts.find(
    (item) => String(item.id) === String(originAccountEl.value),
  );
  const amount = parseAmount();

  if (!account) {
    showError("Selecciona la cuenta de origen.");
    return;
  }

  if (!Number.isFinite(amount)) {
    showError("Ingresa un monto mayor que cero.");
    amountEl.focus();
    return;
  }

  if (isTransfer) {
    if (amount > Number(account.balance ?? 0)) {
      showError("El monto supera el saldo disponible de la cuenta.");
      amountEl.focus();
      return;
    }
  } else {
    try {
      validateDepositWithdrawalRequest({
        tipo: operation.apiType,
        account,
        authenticatedUserId: user.id,
        rawAmount: amount,
      });
    } catch (error) {
      showError(error.mensaje ?? "Ingresa un monto válido.");
      amountEl.focus();
      return;
    }
  }

  let destination = null;

  if (isTransfer) {
    const destinationNumber = destinationAccountEl.value.replace(/\D/g, "");

    if (!destinationNumber) {
      showError("Ingresa el número de la cuenta destino.");
      destinationAccountEl.focus();
      return;
    }

    const originNumber = String(account.number ?? "").replace(/\D/g, "");
    if (destinationNumber === originNumber) {
      showError("La cuenta destino debe ser diferente a la cuenta origen.");
      destinationAccountEl.focus();
      return;
    }

    try {
      destination = await getAccountByNumber(destinationNumber);
    } catch (error) {
      console.error("Error al buscar la cuenta destino:", error);
      showError(
        "No pudimos consultar la cuenta destino. Inténtalo nuevamente.",
      );
      return;
    }

    if (!destination) {
      showError("No encontramos una cuenta con ese número.");
      destinationAccountEl.focus();
      return;
    }

    if (String(destination.id) === String(account.id)) {
      showError("La cuenta destino debe ser diferente a la cuenta origen.");
      destinationAccountEl.focus();
      return;
    }

    if (!(await ensureTransferAllowed(account, destination))) return;
  } else if (!(await ensureAccountActive(account, operation.apiType))) {
    return;
  }

  const sourceAccountLabel = getAccountLabel(account);
  const destinationAccountLabel = destination
    ? getAccountLabel(destination)
    : "";

  const isConfirmed = await confirmOperation({
    operationLabel: operation.title,
    amount,
    sourceAccountLabel,
    sourceLabel: operation.accountLabel,
    destinationAccountLabel,
    destinationLabel: "Cuenta destino",
    details: [
      {
        label: "Saldo disponible",
        value: formatOperationAmount(account.balance),
      },
    ],
    confirmButtonText: operation.title,
    cancelButtonText: "Cancelar",
  });

  if (!isConfirmed) return;

  setButtonBusy(submitButton, true, `${operation.title}...`);

  try {
    const result = await runOperation(account, amount, destination);

    applyBalanceUpdates(result.balances);
    setButtonBusy(submitButton, false);

    const nextAction = await showOperationReceipt({
      operationLabel: result.operationLabel,
      amount: result.amount,
      sourceAccountLabel: result.sourceAccountLabel,
      sourceLabel: result.sourceLabel,
      destinationAccountLabel: result.destinationAccountLabel,
      destinationLabel: result.destinationLabel,
      resultingBalance: result.resultingBalance,
      date: result.date,
      reference: result.reference,
      details: result.details,
    });

    if (nextAction === "dashboard") {
      window.location.href = "./dashboard.html";
      return;
    }

    if (nextAction === "history") {
      window.location.href = "./transacciones.html";
      return;
    }

    amountEl.value = "";
    clearError();
    updateAccountHint();
    amountEl.focus();
  } catch (error) {
    console.error("Error al realizar la operación:", error);
    setButtonBusy(submitButton, false);

    const hasOperationCode = Boolean(error?.code || error?.codigo);
    const code = hasOperationCode
      ? (error.code ?? error.codigo)
      : error instanceof TypeError
        ? "ERROR_RED"
        : "ERROR_SERVIDOR";

    await showOperationError({
      code,
      message: hasOperationCode ? (error.message ?? error.mensaje) : undefined,
      rollback: Boolean(error?.rollback),
    });
  }
}

function bindEvents() {
  originAccountEl.addEventListener("change", updateAccountHint);
  formEl.addEventListener("submit", handleSubmit);
}

async function init() {
  if (!user?.id) return;

  configurePage();
  bindEvents();

  try {
    const response = await getAccountsByUser(user.id);
    accounts = (Array.isArray(response) ? response : []).filter(
      (account) => String(account.userId) === String(user.id),
    );

    renderAccounts();
  } catch (error) {
    console.error("Error al cargar las cuentas:", error);
    showError(
      "No pudimos cargar tus cuentas. Verifica que JSON Server esté activo.",
    );
    submitButton.disabled = true;

    await Swal.fire({
      icon: "error",
      title: "Error de conexión",
      text: "No se pudieron cargar tus cuentas. Inténtalo más tarde.",
      confirmButtonColor: "#032A55",
    });
  }
}

if (user) init();

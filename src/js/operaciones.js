import Swal from "sweetalert2";
import {
  createTransaction,
  getAccountByNumber,
  getAccountsByUser,
  updateAccount,
} from "./api.js";
import { ensureAccountActive, ensureTransferAllowed } from "./accountStatus.js";
import { user } from "./layout.js";

const OPERATIONS = {
  transferencia: {
    key: "transferencia",
    title: "Transferir",
    subtitle: "Envía dinero a otra cuenta BigBank.",
    successTitle: "Transferencia realizada",
    apiType: "transfer",
    accountLabel: "Cuenta origen",
  },
  deposito: {
    key: "deposito",
    title: "Depositar",
    subtitle: "Agrega dinero a una de tus cuentas.",
    successTitle: "Depósito realizado",
    apiType: "deposit",
    accountLabel: "Cuenta destino",
  },
  retiro: {
    key: "retiro",
    title: "Retirar",
    subtitle: "Retira dinero de una de tus cuentas.",
    successTitle: "Retiro realizado",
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

const requestedKey = new URLSearchParams(window.location.search).get("tipo") ?? "";
const operation = OPERATIONS[KEY_ALIASES[requestedKey] ?? "transferencia"];
const isTransfer = operation.key === "transferencia";

let accounts = [];

function formatCurrency(amount) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(amount ?? 0));
}

function getTypeLabel(type) {
  return ACCOUNT_TYPE_LABELS[String(type ?? "").trim().toLowerCase()] ?? "Cuenta";
}

function getLastFour(account) {
  return String(account?.number ?? "").replace(/\D/g, "").slice(-4) || "••••";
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
  const statusLabel = status === "active" ? "Activa" : status === "blocked" ? "Bloqueada" : status;

  originAccountHintEl.textContent = `Saldo disponible: ${formatCurrency(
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

function renderAccounts() {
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
    option.textContent = `${getTypeLabel(account.type)} •••• ${getLastFour(
      account,
    )} — ${formatCurrency(account.balance)}`;
    originAccountEl.appendChild(option);
  }

  originAccountEl.value = accounts[0].id;
  updateAccountHint();
}

function parseAmount() {
  const amount = Math.round(Number(amountEl.value));
  return Number.isFinite(amount) && amount > 0 ? amount : NaN;
}

async function runOperation(account, amount, destination) {
  const now = new Date().toISOString();
  const originLast4 = getLastFour(account);
  const originBalance = Number(account.balance ?? 0);

  if (isTransfer) {
    const destinationBalance = Number(destination.balance ?? 0);
    const destinationLast4 = getLastFour(destination);

    await updateAccount(account.id, { balance: originBalance - amount });
    await updateAccount(destination.id, { balance: destinationBalance + amount });

    await createTransaction({
      accountId: account.id,
      type: "transfer_out",
      amount,
      description: `Transferencia enviada a cuenta •••• ${destinationLast4}`,
      targetAccount: destination.number,
      balanceAfter: originBalance - amount,
      date: now,
    });

    await createTransaction({
      accountId: destination.id,
      type: "transfer_in",
      amount,
      description: `Transferencia recibida de cuenta •••• ${originLast4}`,
      targetAccount: account.number,
      balanceAfter: destinationBalance + amount,
      date: now,
    });

    return `Enviaste ${formatCurrency(amount)} a la cuenta •••• ${destinationLast4}.`;
  }

  const isDeposit = operation.key === "deposito";
  const newBalance = isDeposit ? originBalance + amount : originBalance - amount;

  await updateAccount(account.id, { balance: newBalance });

  await createTransaction({
    accountId: account.id,
    type: isDeposit ? "deposit" : "withdrawal",
    amount,
    description: isDeposit
      ? `Depósito en cuenta •••• ${originLast4}`
      : `Retiro de cuenta •••• ${originLast4}`,
    targetAccount: null,
    balanceAfter: newBalance,
    date: now,
  });

  return isDeposit
    ? `Agregaste ${formatCurrency(amount)} a tu cuenta •••• ${originLast4}.`
    : `Retiraste ${formatCurrency(amount)} de tu cuenta •••• ${originLast4}.`;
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

  if ((operation.key === "retiro" || isTransfer) && amount > Number(account.balance ?? 0)) {
    showError("El monto supera el saldo disponible de la cuenta.");
    amountEl.focus();
    return;
  }

  let destination = null;

  if (isTransfer) {
    const destinationNumber = destinationAccountEl.value.replace(/\D/g, "");

    if (!destinationNumber) {
      showError("Ingresa el número de la cuenta destino.");
      destinationAccountEl.focus();
      return;
    }

    try {
      destination = await getAccountByNumber(destinationNumber);
    } catch (error) {
      console.error("Error al buscar la cuenta destino:", error);
      showError("No pudimos consultar la cuenta destino. Inténtalo nuevamente.");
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

  const destinationLabel = destination ? ` la cuenta •••• ${getLastFour(destination)}` : "";
  const confirmationText = isTransfer
    ? `Se enviarán ${formatCurrency(amount)} desde la cuenta •••• ${getLastFour(
        account,
      )} a${destinationLabel}.`
    : `${operation.title} ${formatCurrency(amount)} ${
        operation.key === "deposito" ? "en" : "de"
      } la cuenta •••• ${getLastFour(account)}.`;

  const { isConfirmed } = await Swal.fire({
    icon: "question",
    title: `¿Confirmas la operación?`,
    text: confirmationText,
    showCancelButton: true,
    reverseButtons: true,
    confirmButtonText: operation.title,
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#032A55",
  });

  if (!isConfirmed) return;

  submitButton.disabled = true;

  try {
    const successText = await runOperation(account, amount, destination);

    await Swal.fire({
      icon: "success",
      title: operation.successTitle,
      text: successText,
      timer: 1800,
      showConfirmButton: false,
    });

    window.location.href = "./dashboard.html";
  } catch (error) {
    console.error("Error al realizar la operación:", error);
    submitButton.disabled = false;

    await Swal.fire({
      icon: "error",
      title: "No se pudo completar la operación",
      text: "Inténtalo nuevamente. Verifica que el servidor de datos esté activo.",
      confirmButtonColor: "#032A55",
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
    showError("No pudimos cargar tus cuentas. Verifica que JSON Server esté activo.");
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

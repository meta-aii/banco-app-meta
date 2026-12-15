import Swal from "sweetalert2";
import {
  createAccount,
  createTransaction,
  deleteTransaction,
  getAccountByNumber,
  getAccountsByUser,
  getTransactionsByAccount,
  updateAccount,
} from "./api.js";
import { isAccountBlocked } from "./accountStatus.js";
import { user } from "./layout.js";

const accountsListEl = document.getElementById("accounts-list");
const accountDetailEl = document.getElementById("account-detail");
const transactionsListEl = document.getElementById("transactions-list");
const previousAccountButton = document.querySelector("[data-accounts-previous]");
const nextAccountButton = document.querySelector("[data-accounts-next]");
const openAccountButton = document.getElementById("open-account-dialog");
const newAccountDialog = document.getElementById("new-account-dialog");
const newAccountForm = document.getElementById("new-account-form");
const createAccountSubmit = document.getElementById("create-account-submit");
const accountOperationDialog = document.getElementById("account-operation-dialog");
const accountOperationForm = document.getElementById("account-operation-form");
const accountOperationType = document.getElementById("account-operation-type");
const accountOperationSource = document.getElementById("account-operation-source");
const accountOperationAmount = document.getElementById("account-operation-amount");
const accountOperationSubmit = document.getElementById("account-operation-submit");
const transferTargetField = document.getElementById("transfer-target-field");
const transferTargetAccount = document.getElementById("transfer-target-account");
const accountOperationError = document.getElementById("account-operation-error");

const ACCOUNT_TYPE_LABELS = {
  savings: "Ahorros",
  current: "Corriente",
  checking: "Corriente",
};

const STATUS_META = {
  active: { label: "Activa", dot: "bg-brand-income" },
  inactive: { label: "Inactiva", dot: "bg-brand-warning" },
  blocked: { label: "Bloqueada", dot: "bg-brand-expense" },
  suspended: { label: "Suspendida", dot: "bg-brand-expense" },
};

const OUTFLOW_TYPES = new Set(["withdrawal", "withdraw", "transfer_out", "debit"]);

let selectedAccountId = null;

let accounts = [];

const LOCK_ICON = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
  </svg>`;

function formatCurrency(amount) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(amount ?? 0));
}

function formatTransactionDate(value) {
  if (value === null || value === undefined || value === "") return "Fecha no disponible";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Fecha no disponible";

  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Bogota",
  }).format(date);
}

function getAccountTypeLabel(type) {
  return ACCOUNT_TYPE_LABELS[String(type ?? "").trim().toLowerCase()] ?? "Cuenta";
}

function getAccountStatus(status) {
  const key = String(status ?? "active").trim().toLowerCase();
  return STATUS_META[key] ?? {
    label: "No disponible",
    dot: "bg-brand-muted",
  };
}

function isAccountActive(account) {
  return String(account.status ?? "active").trim().toLowerCase() === "active";
}

function updateCarouselControls() {
  const hasMultipleAccounts = accountsListEl.children.length > 1;
  previousAccountButton.hidden = !hasMultipleAccounts;
  nextAccountButton.hidden = !hasMultipleAccounts;
  previousAccountButton.disabled = accountsListEl.scrollLeft <= 1;
  nextAccountButton.disabled =
    accountsListEl.scrollLeft + accountsListEl.clientWidth >= accountsListEl.scrollWidth - 1;
}

function scrollAccounts(direction) {
  const firstCard = accountsListEl.querySelector("[data-account-id]");
  if (!firstCard) return;

  const gap = Number.parseFloat(getComputedStyle(accountsListEl).columnGap) || 0;
  accountsListEl.scrollBy({
    left: direction * (firstCard.getBoundingClientRect().width + gap),
    behavior: "smooth",
  });
}

function updateSelectedCard() {
  accountsListEl.querySelectorAll("[data-account-id]").forEach((card) => {
    const isSelected = String(card.dataset.accountId) === String(selectedAccountId);
    card.setAttribute("aria-pressed", String(isSelected));
    card.classList.toggle("ring-2", isSelected);
    card.classList.toggle("ring-brand-yellow", isSelected);
    card.classList.toggle("ring-offset-2", isSelected);
    card.classList.toggle("ring-offset-brand-surface", isSelected);
    card.classList.toggle("scale-[1.03]", isSelected);
  });
}

async function generateAccountNumber() {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const randomValue = new Uint32Array(1);
    crypto.getRandomValues(randomValue);
    const number = `4${String(randomValue[0] % 1_000_000_000).padStart(9, "0")}`;
    if (!(await getAccountByNumber(number))) return number;
  }

  throw new Error("No se pudo generar un número de cuenta único.");
}

function renderAccounts(accounts) {
  accountsListEl.innerHTML = "";

  if (!accounts.length) {
    accountsListEl.innerHTML = `<p class="text-brand-muted text-sm">No tienes cuentas registradas.</p>`;
    accountDetailEl.innerHTML = `<p class="text-brand-muted">Sin cuenta seleccionada.</p>`;
    transactionsListEl.innerHTML = "";
    updateCarouselControls();
    return;
  }

  accounts.forEach((account, index) => {
    const isSelected = String(account.id) === String(selectedAccountId);
    const typeLabel = getAccountTypeLabel(account.type);
    const status = getAccountStatus(account.status);
    const statusKey = String(account.status || "active").toLowerCase();
    const isLocked = statusKey === "blocked" || statusKey === "suspended";
    const isSavings = account.type === "savings";
    const accountNumber = String(account.number ?? "").replace(/\D/g, "");
    const lastFour = accountNumber.slice(-4) || "••••";
    const balance = formatCurrency(account.balance);
    const card = document.createElement("button");
    card.type = "button";
    card.dataset.accountId = account.id;
    card.setAttribute("aria-pressed", String(isSelected));
    card.setAttribute(
      "aria-label",
      `Cuenta ${typeLabel} terminada en ${lastFour}, saldo ${balance}, ${status.label}`,
    );
    card.dataset.status = statusKey;
    card.style.setProperty("--card-index", index);
    card.className = `product-card ${
      isSavings ? "product-card--savings" : "product-card--current"
    } account-carousel__card flex h-52 basis-[88%] shrink-0 snap-center flex-col justify-between p-5 text-left md:basis-[72%] lg:basis-full ${
      isSelected
        ? "ring-2 ring-brand-yellow ring-offset-2 ring-offset-brand-surface scale-[1.03]"
        : ""
    }`;

    card.innerHTML = `
      <span class="product-card__glow" aria-hidden="true"></span>
      <span class="product-card__hatch" aria-hidden="true"></span>
      <span class="product-card__monogram" aria-hidden="true">${isLocked ? LOCK_ICON : "BB"}</span>
      <span class="product-card__logo" aria-hidden="true">Big<span class="product-card__logo-accent">Bank</span></span>

      <span class="product-card__head relative z-10 flex items-center justify-between gap-3">
        <span class="product-card__type">${typeLabel}</span>
        <span class="product-card__status">
          <span class="product-card__dot ${status.dot}" aria-hidden="true"></span>
          ${status.label}
        </span>
      </span>

      <span class="product-card__number-row relative z-10">
        <span class="product-card__number" aria-hidden="true">
          <span class="product-card__number-masked"><span class="product-card__mask">****</span>${lastFour}</span>
        </span>
      </span>

      <span class="product-card__bottom relative z-10 flex items-end justify-between gap-3">
        <span class="min-w-0">
          <span class="product-card__label block">Saldo disponible</span>
          <span class="product-card__balance block">${balance}</span>
        </span>
        <span class="text-xs font-bold uppercase tracking-wider">Ver detalle</span>
      </span>
    `;

    card.addEventListener("click", () => selectAccount(account));
    accountsListEl.appendChild(card);
  });
  updateCarouselControls();
}

function renderAccountDetail(account) {
  const status = getAccountStatus(account.status);
  const isActive = isAccountActive(account);
  const hasTransferTarget = accounts.some(
    (candidate) =>
      String(candidate.id) !== String(account.id) && isAccountActive(candidate),
  );
  const operationButtonClass =
    "rounded-full border border-brand-border bg-brand-white px-4 py-2 text-sm font-bold text-brand-navy transition hover:bg-brand-yellow-soft disabled:cursor-not-allowed disabled:opacity-50";
  const statusKey = String(account.status ?? "active").trim().toLowerCase();
  const canToggle = statusKey === "active" || isAccountBlocked(account);
  const isBlocked = isAccountBlocked(account);
  const toggleButton = !canToggle
    ? ""
    : `<button
        type="button"
        data-toggle-status
        class="mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
          isBlocked
            ? "bg-brand-navy text-brand-white hover:bg-brand-navy-hover"
            : "border border-brand-expense/40 bg-brand-white text-brand-expense hover:bg-brand-expense/10"
        }"
      >
        <span class="h-4 w-4 [&>svg]:h-full [&>svg]:w-full" aria-hidden="true">${LOCK_ICON}</span>
        ${isBlocked ? "Desbloquear cuenta" : "Bloquear cuenta"}
      </button>`;

  accountDetailEl.innerHTML = `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <span class="text-xs text-brand-muted block">Número de cuenta</span>
        <strong class="text-base">${account.number ?? account.id}</strong>
      </div>
      <div>
        <span class="text-xs text-brand-muted block">Tipo</span>
        <strong class="text-base">${getAccountTypeLabel(account.type)}</strong>
      </div>
      <div>
        <span class="text-xs text-brand-muted block">Estado</span>
        <strong class="inline-flex items-center gap-1.5 text-base">
          <span class="h-2 w-2 rounded-full ${status.dot}" aria-hidden="true"></span>
          ${status.label}
        </strong>
      </div>
      <div>
        <span class="text-xs text-brand-muted block">Saldo disponible</span>
        <strong class="text-lg text-brand-navy">${formatCurrency(account.balance)}</strong>
      </div>
    </div>
    <div class="mt-5 border-t border-brand-border pt-4">
      <h3 class="text-sm font-bold text-brand-navy">Operaciones</h3>
      <div class="mt-3 flex flex-wrap gap-2">
        <button type="button" data-open-account-operation="deposit" class="${operationButtonClass}" ${isActive ? "" : "disabled"}>
          Depositar
        </button>
        <button type="button" data-open-account-operation="withdrawal" class="${operationButtonClass}" ${isActive ? "" : "disabled"}>
          Retirar
        </button>
        <button
          type="button"
          data-open-account-operation="transfer"
          class="${operationButtonClass}"
          ${isActive && hasTransferTarget ? "" : "disabled"}
        >
          Transferir
        </button>
      </div>
      ${
        isActive
          ? ""
          : '<p class="mt-2 text-xs text-brand-expense">Esta cuenta no está activa y no permite operaciones.</p>'
      }
      ${
        isActive && !hasTransferTarget
          ? '<p class="mt-2 text-xs text-brand-muted">Necesitas otra cuenta activa para transferir.</p>'
          : ""
      }
    </div>
    ${toggleButton}
  `;

  accountDetailEl
    .querySelector("[data-toggle-status]")
    ?.addEventListener("click", (event) => {
      toggleAccountStatus(account, event.currentTarget);
    });
}

async function toggleAccountStatus(account, button) {
  const willBlock = !isAccountBlocked(account);
  const typeLabel = getAccountTypeLabel(account.type);
  const lastFour = String(account.number ?? "").replace(/\D/g, "").slice(-4) || "••••";

  const { isConfirmed } = await Swal.fire({
    icon: "warning",
    title: willBlock ? "¿Bloquear esta cuenta?" : "¿Desbloquear esta cuenta?",
    text: willBlock
      ? `La cuenta de ${typeLabel} terminada en ${lastFour} no podrá hacer depósitos, retiros ni transferencias, ni recibirlas, hasta que la desbloquees.`
      : `La cuenta de ${typeLabel} terminada en ${lastFour} volverá a operar con normalidad.`,
    showCancelButton: true,
    reverseButtons: true,
    confirmButtonText: willBlock ? "Sí, bloquear" : "Sí, desbloquear",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#032A55",
  });

  if (!isConfirmed) return;

  button.disabled = true;

  try {
    const updated = await updateAccount(account.id, {
      status: willBlock ? "blocked" : "active",
    });

    const index = accounts.findIndex((item) => String(item.id) === String(account.id));
    if (index === -1) return;

    accounts[index] = { ...accounts[index], status: updated.status };

    const scrollLeft = accountsListEl.scrollLeft;
    renderAccounts(accounts);
    accountsListEl.scrollTo({ left: scrollLeft, behavior: "instant" });
    renderAccountDetail(accounts[index]);

    await Swal.fire({
      icon: "success",
      title: willBlock ? "Cuenta bloqueada" : "Cuenta desbloqueada",
      timer: 1800,
      showConfirmButton: false,
    });
  } catch (error) {
    console.error("Error al actualizar el estado de la cuenta:", error);
    button.disabled = false;

    await Swal.fire({
      icon: "error",
      title: "No se pudo actualizar la cuenta",
      text: "Inténtalo nuevamente.",
      confirmButtonColor: "#032A55",
    });
  }
}

function renderTransactions(transactions, accountId) {
  // Refuerzo en cliente: garantiza que solo se muestren movimientos de este accountId
  const filtered = transactions.filter((tx) => String(tx.accountId) === String(accountId));
  transactionsListEl.innerHTML = "";

  if (!filtered.length) {
    transactionsListEl.innerHTML = `
      <p class="p-4 rounded-lg border border-brand-border bg-brand-white text-brand-muted text-sm">
        Esta cuenta no registra movimientos.
      </p>
    `;
    return;
  }

  for (const tx of filtered) {
    const row = document.createElement("div");
    row.className =
      "p-3 rounded-lg border border-brand-border bg-brand-white flex items-center justify-between gap-2 sm:gap-4";
    const amount = Number(tx.amount ?? 0);
    const type = String(tx.type ?? "").toLowerCase();
    const isOutgoing = OUTFLOW_TYPES.has(type) || amount < 0;
    const amountLabel = `${isOutgoing ? "-" : ""}${formatCurrency(Math.abs(amount))}`;

    row.innerHTML = `
      <div class="min-w-0 flex-1">
        <p class="font-medium">${tx.description ?? tx.type ?? "Movimiento"}</p>
        <p class="text-xs text-brand-muted">${formatTransactionDate(tx.date)}</p>
      </div>
      <span class="shrink-0 whitespace-nowrap text-right text-sm font-semibold tabular-nums sm:text-base ${isOutgoing ? "text-brand-expense" : "text-brand-income"}">
        ${amountLabel}
      </span>
    `;
    transactionsListEl.appendChild(row);
  }
}

function getLastFour(accountNumber) {
  return String(accountNumber ?? "").replace(/\D/g, "").slice(-4) || "••••";
}

function populateTransferTargets(sourceAccount) {
  const transferOption = accountOperationType.querySelector('option[value="transfer"]');
  const targets = accounts.filter(
    (account) =>
      String(account.id) !== String(sourceAccount.id) &&
      isAccountActive(account),
  );

  transferTargetAccount.replaceChildren();
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.disabled = true;
  placeholder.selected = true;
  placeholder.textContent = targets.length
    ? "Selecciona una cuenta"
    : "No tienes otra cuenta activa";
  transferTargetAccount.appendChild(placeholder);

  for (const account of targets) {
    const option = document.createElement("option");
    option.value = String(account.id);
    option.textContent = `${getAccountTypeLabel(account.type)} ••••${getLastFour(account.number)}`;
    transferTargetAccount.appendChild(option);
  }

  transferOption.disabled = targets.length === 0;
}

function updateTransferField() {
  const isTransfer = accountOperationType.value === "transfer";
  transferTargetField.hidden = !isTransfer;
  transferTargetAccount.disabled = !isTransfer;
  transferTargetAccount.required = isTransfer;
}

function openAccountOperation(operation) {
  const sourceAccount = accounts.find(
    (account) => String(account.id) === String(selectedAccountId),
  );
  if (!sourceAccount) return;

  populateTransferTargets(sourceAccount);
  accountOperationType.value = operation;
  accountOperationSource.textContent =
    `Cuenta ${getAccountTypeLabel(sourceAccount.type)} ••••${getLastFour(sourceAccount.number)}`;
  accountOperationForm.reset();
  accountOperationType.value = operation;
  updateTransferField();
  accountOperationDialog.showModal();
}

async function applyAccountOperation(operation, sourceAccount, targetAccount, amount) {
  const now = new Date().toISOString();
  const sourceBalance = Number(sourceAccount.balance);
  const isTransfer = operation === "transfer";
  const sourceNextBalance =
    operation === "deposit" ? sourceBalance + amount : sourceBalance - amount;
  if (!Number.isSafeInteger(sourceNextBalance) || sourceNextBalance < 0) {
    throw new Error("El saldo resultante de la cuenta no es válido.");
  }
  const sourceTransactionType =
    operation === "deposit" ? "deposit" : isTransfer ? "transfer_out" : "withdrawal";
  const sourceDescription =
    operation === "deposit"
      ? "Depósito en cuenta"
      : isTransfer
        ? `Transferencia a cuenta terminada en ${getLastFour(targetAccount.number)}`
        : "Retiro de cuenta";
  const changes = [
    {
      account: sourceAccount,
      newBalance: sourceNextBalance,
      transaction: {
        accountId: sourceAccount.id,
        type: sourceTransactionType,
        amount,
        description: sourceDescription,
        targetAccount: targetAccount?.number ?? null,
        balanceAfter: sourceNextBalance,
        date: now,
      },
    },
  ];

  if (isTransfer) {
    const targetNextBalance = Number(targetAccount.balance) + amount;
    if (!Number.isSafeInteger(targetNextBalance)) {
      throw new Error("El saldo resultante de la cuenta destino no es válido.");
    }
    changes.push({
      account: targetAccount,
      newBalance: targetNextBalance,
      transaction: {
        accountId: targetAccount.id,
        type: "transfer_in",
        amount,
        description: `Transferencia recibida de cuenta terminada en ${getLastFour(sourceAccount.number)}`,
        targetAccount: sourceAccount.number,
        balanceAfter: targetNextBalance,
        date: now,
      },
    });
  }

  const updatedAccounts = [];
  const createdTransactions = [];

  try {
    for (const change of changes) {
      const updated = await updateAccount(change.account.id, {
        balance: change.newBalance,
      });
      updatedAccounts.push({ account: change.account, updated });
    }

    for (const change of changes) {
      const created = await createTransaction(change.transaction);
      if (created?.id === undefined || created?.id === null) {
        throw new Error("El servidor no devolvió el movimiento registrado.");
      }
      createdTransactions.push(created);
    }
  } catch (error) {
    const rollbackErrors = [];

    for (const transaction of createdTransactions.reverse()) {
      try {
        await deleteTransaction(transaction.id);
      } catch (rollbackError) {
        rollbackErrors.push(rollbackError);
      }
    }

    for (const { account } of updatedAccounts.reverse()) {
      try {
        await updateAccount(account.id, { balance: account.balance });
      } catch (rollbackError) {
        rollbackErrors.push(rollbackError);
      }
    }

    if (rollbackErrors.length) {
      console.error("No se pudieron revertir todos los cambios:", rollbackErrors);
      throw new Error(
        "La operación no se completó y algunos cambios no pudieron revertirse. Revisa los saldos y movimientos antes de volver a intentarlo.",
      );
    }

    throw error;
  }

  return updatedAccounts;
}

async function selectAccount(account) {
  selectedAccountId = account.id;
  updateSelectedCard();
  renderAccountDetail(account);
  transactionsListEl.innerHTML = `<p class="text-sm text-brand-muted">Cargando movimientos...</p>`;

  try {
    const transactions = await getTransactionsByAccount(account.id);
    renderTransactions(transactions, account.id);
  } catch (error) {
    console.error("Error al cargar movimientos:", error);
    transactionsListEl.innerHTML = `<p class="text-sm text-brand-expense">No se pudieron cargar los movimientos.</p>`;
  }
}

openAccountButton.addEventListener("click", () => newAccountDialog.showModal());
document.querySelectorAll("[data-close-account-dialog]").forEach((button) => {
  button.addEventListener("click", () => newAccountDialog.close());
});
newAccountDialog.addEventListener("click", (event) => {
  if (event.target === newAccountDialog) newAccountDialog.close();
});
newAccountDialog.addEventListener("close", () => newAccountForm.reset());
accountDetailEl.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("[data-open-account-operation]");
  if (!(button instanceof HTMLButtonElement) || button.disabled) return;
  openAccountOperation(button.dataset.openAccountOperation);
});
accountOperationType.addEventListener("change", updateTransferField);
document.querySelectorAll("[data-close-operation-dialog]").forEach((button) => {
  button.addEventListener("click", () => accountOperationDialog.close());
});
accountOperationDialog.addEventListener("click", (event) => {
  if (event.target === accountOperationDialog) accountOperationDialog.close();
});
accountOperationDialog.addEventListener("close", () => {
  accountOperationForm.reset();
  accountOperationError.textContent = "";
  accountOperationError.hidden = true;
  updateTransferField();
});

newAccountForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!user?.id) return;

  const formData = new FormData(newAccountForm);
  const type = formData.get("type");
  if (type !== "savings" && type !== "current") return;

  createAccountSubmit.disabled = true;

  try {
    const numericUserId = Number(user.id);
    const account = await createAccount({
      userId: Number.isSafeInteger(numericUserId) ? numericUserId : user.id,
      number: await generateAccountNumber(),
      type,
      balance: 0,
      status: "active",
      createdAt: new Date().toISOString(),
    });

    if (account?.id === undefined || account?.id === null) {
      throw new Error("El servidor no devolvió la cuenta creada.");
    }

    accounts = [...accounts, account];
    selectedAccountId = account.id;
    renderAccounts(accounts);
    accountsListEl.lastElementChild?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "center",
    });
    newAccountDialog.close();
    await selectAccount(account);

    await Swal.fire({
      icon: "success",
      title: "Cuenta creada",
      text: `Tu cuenta de ${getAccountTypeLabel(type)} está lista.`,
      timer: 1400,
      showConfirmButton: false,
    });
  } catch (error) {
    console.error("Error al crear la cuenta:", error);
    await Swal.fire({
      icon: "error",
      title: "No se pudo crear la cuenta",
      text: "Verifica tu conexión e inténtalo de nuevo.",
      confirmButtonColor: "#032A55",
    });
  } finally {
    createAccountSubmit.disabled = false;
  }
});

accountOperationForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  accountOperationError.hidden = true;
  accountOperationError.textContent = "";

  const sourceAccount = accounts.find(
    (account) => String(account.id) === String(selectedAccountId),
  );
  const formData = new FormData(accountOperationForm);
  const operation = formData.get("operation");
  const amount = Number(formData.get("amount"));
  const targetAccount =
    operation === "transfer"
      ? accounts.find((account) => String(account.id) === formData.get("targetAccount"))
      : null;

  if (!sourceAccount || !isAccountActive(sourceAccount)) {
    accountOperationError.textContent = "Selecciona una cuenta activa para continuar.";
    accountOperationError.hidden = false;
    return;
  }

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    accountOperationError.textContent = "Ingresa un monto entero mayor que cero.";
    accountOperationError.hidden = false;
    return;
  }

  const sourceBalance = Number(sourceAccount.balance ?? 0);
  if (!Number.isSafeInteger(sourceBalance) || sourceBalance < 0) {
    accountOperationError.textContent = "El saldo de la cuenta no es válido.";
    accountOperationError.hidden = false;
    return;
  }

  if (operation !== "deposit" && amount > sourceBalance) {
    accountOperationError.textContent = "El saldo disponible no alcanza para esta operación.";
    accountOperationError.hidden = false;
    return;
  }

  if (
    operation === "transfer" &&
    (!targetAccount ||
      String(targetAccount.id) === String(sourceAccount.id) ||
      !isAccountActive(targetAccount))
  ) {
    accountOperationError.textContent = "Selecciona una cuenta destino válida.";
    accountOperationError.hidden = false;
    return;
  }

  if (
    operation === "transfer" &&
    (!Number.isSafeInteger(Number(targetAccount.balance)) ||
      Number(targetAccount.balance) < 0)
  ) {
    accountOperationError.textContent = "El saldo de la cuenta destino no es válido.";
    accountOperationError.hidden = false;
    return;
  }

  if (!["deposit", "withdrawal", "transfer"].includes(operation)) {
    accountOperationError.textContent = "Selecciona un tipo de movimiento válido.";
    accountOperationError.hidden = false;
    return;
  }

  accountOperationSubmit.disabled = true;

  try {
    const updatedAccounts = await applyAccountOperation(
      operation,
      sourceAccount,
      targetAccount,
      amount,
    );
    accounts = accounts.map((account) => {
      const update = updatedAccounts.find(
        (entry) => String(entry.account.id) === String(account.id),
      );
      return update?.updated ?? account;
    });

    const updatedSource = accounts.find(
      (account) => String(account.id) === String(sourceAccount.id),
    );
    selectedAccountId = updatedSource.id;
    renderAccounts(accounts);
    accountOperationDialog.close();
    await selectAccount(updatedSource);

    const successMessage = {
      deposit: "El depósito se registró correctamente.",
      withdrawal: "El retiro se registró correctamente.",
      transfer: "La transferencia se registró correctamente.",
    }[operation];

    await Swal.fire({
      icon: "success",
      title: "Movimiento registrado",
      text: successMessage,
      timer: 1500,
      showConfirmButton: false,
    });
  } catch (error) {
    console.error("Error al registrar el movimiento:", error);
    accountOperationError.textContent =
      error instanceof Error ? error.message : "No se pudo registrar el movimiento.";
    accountOperationError.hidden = false;
  } finally {
    accountOperationSubmit.disabled = false;
  }
});

previousAccountButton.addEventListener("click", () => scrollAccounts(-1));
nextAccountButton.addEventListener("click", () => scrollAccounts(1));
accountsListEl.addEventListener("scroll", updateCarouselControls, { passive: true });
window.addEventListener("resize", updateCarouselControls);

async function init() {
  if (!user?.id) return;

  try {
    accounts = await getAccountsByUser(user.id);
    selectedAccountId = accounts[0]?.id ?? null;
    renderAccounts(accounts);

    if (accounts[0]) {
      await selectAccount(accounts[0]);
    }
  } catch (error) {
    console.error("Error al cargar cuentas:", error);
    await Swal.fire({
      icon: "error",
      title: "Error de conexión",
      text: "No se pudieron cargar tus cuentas. Verifica que JSON Server esté activo.",
      confirmButtonColor: "#032A55",
    });
  }
}

if (user) init();
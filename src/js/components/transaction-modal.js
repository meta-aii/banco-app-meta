import { formatMoney } from "../dashboard/dashboardAccounts.js";

const INCOMING_TYPES = new Set(["deposit", "transfer_in"]);

const TYPE_LABELS = {
  deposit: "Depósito",
  withdrawal: "Retiro",
  withdraw: "Retiro",
  transfer_in: "Transferencia recibida",
  transfer_out: "Transferencia enviada",
  transfer: "Transferencia",
  debit: "Débito",
};

const ACCOUNT_TYPE_LABELS = {
  savings: "Ahorros",
  current: "Corriente",
  checking: "Corriente",
};

const ARROW_IN_ICON = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="h-6 w-6">
    <path d="M12 5v14" />
    <path d="m6 13 6 6 6-6" />
  </svg>`;

const ARROW_OUT_ICON = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="h-6 w-6">
    <path d="M12 19V5" />
    <path d="m6 11 6-6 6 6" />
  </svg>`;

const CLOSE_ICON = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true" class="h-4 w-4">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>`;

let activeModal = null;

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}

function isIncomingTransaction(transaction) {
  const amount = Number(transaction?.amount ?? 0);
  const type = String(transaction?.type ?? "").toLowerCase();

  return INCOMING_TYPES.has(type) || (amount >= 0 && !type);
}

function getTypeLabel(type) {
  const key = String(type ?? "").trim().toLowerCase();
  return TYPE_LABELS[key] ?? (key ? key : "Movimiento");
}

function getAccountLabel(account, transaction) {
  if (!account) {
    return transaction?.accountId
      ? `Cuenta #${transaction.accountId}`
      : "No disponible";
  }

  const typeLabel =
    ACCOUNT_TYPE_LABELS[String(account.type ?? "").trim().toLowerCase()] ??
    "Cuenta";
  const last4 = String(account.number ?? "").replace(/\D/g, "").slice(-4);

  return last4 ? `${typeLabel} •••• ${last4}` : typeLabel;
}

function formatAccountNumber(value) {
  return String(value ?? "")
    .replace(/\D/g, "")
    .replace(/(\d{4})(?=\d)/g, "$1 ")
    .trim();
}

function formatFullDate(value) {
  if (value === null || value === undefined || value === "") {
    return "Fecha no disponible";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Fecha no disponible";

  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Bogota",
  }).format(date);
}

function buildRows(transaction, account, typeLabel) {
  const amount = Number(transaction.amount ?? 0);
  const incoming = isIncomingTransaction(transaction);
  const type = String(transaction.type ?? "").toLowerCase();
  const targetAccount = formatAccountNumber(transaction.targetAccount);
  const balanceAfter = Number(transaction.balanceAfter);
  const rows = [
    { label: "Tipo de movimiento", value: typeLabel },
    {
      label: "Monto",
      value: `${incoming ? "+" : "−"} ${formatMoney(Math.abs(amount))}`,
    },
    { label: "Cuenta", value: getAccountLabel(account, transaction) },
  ];

  if (targetAccount) {
    rows.push({
      label:
        type === "transfer_in"
          ? "Cuenta origen"
          : type === "transfer_out"
            ? "Cuenta destino"
            : "Cuenta relacionada",
      value: targetAccount,
    });
  }

  if (
    transaction.balanceAfter !== null &&
    transaction.balanceAfter !== undefined &&
    Number.isFinite(balanceAfter)
  ) {
    rows.push({
      label: "Saldo después del movimiento",
      value: formatMoney(balanceAfter),
    });
  }

  rows.push({ label: "Fecha y hora", value: formatFullDate(transaction.date) });

  if (transaction.reference) {
    rows.push({ label: "Referencia", value: transaction.reference });
  }

  if (transaction.id !== null && transaction.id !== undefined) {
    rows.push({ label: "ID del movimiento", value: `#${transaction.id}` });
  }

  return rows;
}

function buildModal(transaction, account) {
  const incoming = isIncomingTransaction(transaction);
  const amount = Number(transaction.amount ?? 0);
  const typeLabel = getTypeLabel(transaction.type);
  const description = transaction.description ?? typeLabel;
  const rows = buildRows(transaction, account, typeLabel);

  const root = document.createElement("div");
  root.className = "transaction-modal";
  root.dataset.transactionModal = "";
  root.innerHTML = `
    <div class="transaction-modal__backdrop animate__animated animate__fadeIn animate__faster" data-modal-close></div>
    <div
      class="transaction-modal__panel animate__animated animate__zoomIn animate__faster"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transaction-modal-title"
      tabindex="-1"
    >
      <header class="flex items-start justify-between gap-4">
        <div class="flex min-w-0 items-center gap-3">
          <span class="grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${
            incoming
              ? "bg-brand-income/10 text-brand-income"
              : "bg-brand-surface text-brand-navy"
          }">
            ${incoming ? ARROW_IN_ICON : ARROW_OUT_ICON}
          </span>
          <div class="min-w-0">
            <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
              Detalle del movimiento
            </p>
            <h2
              id="transaction-modal-title"
              class="mt-0.5 truncate text-lg font-extrabold tracking-tight text-brand-navy"
            >
              ${escapeHtml(typeLabel)}
            </h2>
          </div>
        </div>

        <button
          type="button"
          data-modal-close
          class="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-brand-border bg-brand-white text-brand-muted transition hover:bg-brand-surface hover:text-brand-navy"
          aria-label="Cerrar detalle del movimiento"
        >
          ${CLOSE_ICON}
        </button>
      </header>

      <div class="mt-5 rounded-2xl bg-brand-surface p-4 text-center">
        <p class="text-xs font-semibold text-brand-muted">
          ${escapeHtml(description)}
        </p>
        <p class="mt-1 text-3xl font-extrabold tracking-tight tabular-nums ${
          incoming ? "text-brand-income" : "text-brand-navy"
        }">
          ${escapeHtml(`${incoming ? "+" : "−"} ${formatMoney(Math.abs(amount))}`)}
        </p>
      </div>

      <dl class="mt-4 grid gap-2.5 text-sm">
        ${rows
          .map(
            (row) => `
              <div class="flex items-start justify-between gap-4">
                <dt class="shrink-0 text-brand-muted">${escapeHtml(row.label)}</dt>
                <dd class="min-w-0 text-right font-semibold text-brand-navy tabular-nums">
                  ${escapeHtml(row.value)}
                </dd>
              </div>`,
          )
          .join("")}
      </dl>

      <button
        type="button"
        data-modal-close
        class="mt-5 min-h-11 w-full rounded-full bg-brand-navy px-4 py-2.5 text-sm font-bold text-brand-white transition hover:bg-brand-navy-hover"
      >
        Cerrar
      </button>
    </div>`;

  return root;
}

function shouldUseViewTransition() {
  return (
    typeof document.startViewTransition === "function" &&
    !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

function closeModal() {
  if (!activeModal) return;

  const state = activeModal;
  activeModal = null;
  document.removeEventListener("keydown", state.keydownHandler, true);

  const remove = () => {
    state.root.remove();
    document.body.classList.remove("transaction-modal-open");
  };

  if (shouldUseViewTransition()) {
    try {
      const transition = document.startViewTransition(remove);
      transition.finished?.finally(() => {
        if (state.trigger?.isConnected) {
          state.trigger.focus({ preventScroll: true });
        }
      });
      return;
    } catch {
      // Si la transición falla, se cierra de forma inmediata.
    }
  }

  remove();

  if (state.trigger?.isConnected) {
    state.trigger.focus({ preventScroll: true });
  }
}

export function openTransactionModal(transaction, account) {
  if (!transaction || activeModal) return;

  const root = buildModal(transaction, account);
  const panel = root.querySelector(".transaction-modal__panel");
  const trigger =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;

  const keydownHandler = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeModal();
      return;
    }

    if (event.key !== "Tab") return;

    const focusable = Array.from(
      root.querySelectorAll(
        'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => element.offsetParent !== null);

    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;

    if (!root.contains(active) || active === panel) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
      return;
    }

    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  activeModal = { root, panel, keydownHandler, trigger };
  document.addEventListener("keydown", keydownHandler, true);

  root.querySelectorAll("[data-modal-close]").forEach((element) => {
    element.addEventListener("click", () => closeModal());
  });

  const mount = () => {
    document.body.classList.add("transaction-modal-open");
    document.body.appendChild(root);
    panel?.focus({ preventScroll: true });
  };

  if (shouldUseViewTransition()) {
    try {
      document.startViewTransition(mount);
      return;
    } catch {
      // Fallback a apertura sin transición.
    }
  }

  root.classList.add("is-fallback");
  mount();
}

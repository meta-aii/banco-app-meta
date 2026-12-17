import Swal from "sweetalert2";
import { formatOperationAmount } from "./confirmacion.js";

const DATE_FORMATTER = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Bogota",
});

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

function rowMarkup(label, value) {
  return `
    <div class="flex items-start justify-between gap-4">
      <dt class="shrink-0 text-brand-muted">${escapeHtml(label)}</dt>
      <dd class="min-w-0 text-right font-semibold text-brand-navy">${escapeHtml(value)}</dd>
    </div>`;
}

export function formatOperationDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "Fecha no disponible";

  return DATE_FORMATTER.format(date);
}

function buildReceiptMarkup({
  operationLabel,
  amount,
  status,
  sourceAccountLabel,
  sourceLabel,
  destinationAccountLabel,
  destinationLabel,
  resultingBalance,
  date,
  reference,
  details,
}) {
  const rows = [
    sourceAccountLabel
      ? rowMarkup(sourceLabel, sourceAccountLabel)
      : "",
    destinationAccountLabel
      ? rowMarkup(destinationLabel, destinationAccountLabel)
      : "",
    Number.isFinite(Number(resultingBalance))
      ? rowMarkup("Saldo resultante", formatOperationAmount(resultingBalance))
      : "",
    rowMarkup("Fecha y hora", formatOperationDate(date)),
    rowMarkup("Referencia", reference || "—"),
    ...(Array.isArray(details)
      ? details
          .filter((detail) => detail?.label && detail?.value)
          .map((detail) => rowMarkup(detail.label, detail.value))
      : []),
  ]
    .filter(Boolean)
    .join("");

  return `
    <div class="text-left">
      <div class="flex items-center justify-between gap-3 rounded-2xl bg-brand-yellow-soft px-4 py-3">
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">Estado</p>
          <p class="mt-0.5 text-sm font-extrabold text-brand-navy">${escapeHtml(status)}</p>
        </div>
        <span class="rounded-full bg-brand-white px-3 py-1 text-[11px] font-extrabold text-brand-navy">
          BigBank
        </span>
      </div>

      <p class="mt-5 text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
        ${escapeHtml(operationLabel)}
      </p>
      <p class="mt-1 text-center text-3xl font-extrabold tracking-tight text-brand-navy tabular-nums">
        ${escapeHtml(formatOperationAmount(amount))}
      </p>

      <dl class="mt-4 grid gap-2.5 rounded-2xl bg-brand-surface p-4 text-sm">
        ${rows}
      </dl>

      <p class="mt-3 text-center text-[11px] leading-relaxed text-brand-muted">
        Conserva este comprobante como soporte de tu operación.
      </p>
    </div>`;
}

/**
 * Muestra el comprobante de una operación exitosa.
 *
 * @param {object} options
 * @param {string} options.operationLabel Tipo visible de la operación.
 * @param {number|string} options.amount Monto de la operación.
 * @param {string} [options.status] Estado mostrado en el comprobante.
 * @param {string} [options.sourceAccountLabel] Cuenta origen/destino ya formateada.
 * @param {string} [options.sourceLabel] Etiqueta de la cuenta principal.
 * @param {string} [options.destinationAccountLabel] Cuenta destino ya formateada.
 * @param {string} [options.destinationLabel] Etiqueta de la cuenta destino.
 * @param {number|string} [options.resultingBalance] Saldo después de la operación.
 * @param {string|Date} [options.date] Fecha de la operación.
 * @param {string} options.reference Referencia única de la operación.
 * @param {Array<{label: string, value: string}>} [options.details] Filas adicionales.
 * @returns {Promise<"dashboard"|"history"|"stay">} Acción elegida por el usuario.
 */
export async function showOperationReceipt({
  operationLabel = "Operación",
  amount,
  status = "Completada",
  sourceAccountLabel = "",
  sourceLabel = "Cuenta origen",
  destinationAccountLabel = "",
  destinationLabel = "Cuenta destino",
  resultingBalance,
  date = new Date(),
  reference,
  details = [],
} = {}) {
  const { isConfirmed, isDenied } = await Swal.fire({
    icon: "success",
    title: "Comprobante de operación",
    html: buildReceiptMarkup({
      operationLabel,
      amount,
      status,
      sourceAccountLabel,
      sourceLabel,
      destinationAccountLabel,
      destinationLabel,
      resultingBalance,
      date,
      reference,
      details,
    }),
    width: "min(92vw, 30rem)",
    showDenyButton: true,
    showCancelButton: true,
    confirmButtonText: "Ir al inicio",
    denyButtonText: "Ver historial",
    cancelButtonText: "Seguir operando",
    confirmButtonColor: "#032A55",
    denyButtonColor: "#52677D",
    cancelButtonColor: "#F4F7FA",
    allowOutsideClick: false,
    allowEscapeKey: false,
    didOpen: () => {
      const cancelButton = document.querySelector(".swal2-cancel");
      cancelButton?.style.setProperty("color", "#032A55");
      cancelButton?.style.setProperty("font-weight", "700");
    },
  });

  if (isDenied) return "history";
  if (isConfirmed) return "dashboard";
  return "stay";
}

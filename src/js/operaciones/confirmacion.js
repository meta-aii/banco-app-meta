import Swal from "sweetalert2";

const CURRENCY_FORMATTER = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

const ERROR_MESSAGES = {
  MONTO_INVALIDO: "El monto ingresado no es válido. Debe ser un número entero mayor que cero.",
  OPERACION_INVALIDA: "El tipo de operación no es válido.",
  SALDO_INSUFICIENTE: "El monto supera el saldo disponible de la cuenta.",
  CUENTA_BLOQUEADA:
    "La cuenta está bloqueada y no puede realizar esta operación. Puedes desbloquearla desde Mis cuentas.",
  CUENTA_INACTIVA:
    "Ambas cuentas deben estar en estado activo para realizar la transferencia.",
  CUENTA_AJENA:
    "La cuenta destino debe pertenecer al mismo usuario para una transferencia entre cuentas propias.",
  CUENTAS_DIFERENTES:
    "La cuenta destino debe ser diferente a la cuenta origen.",
  MISMA_CUENTA: "La cuenta destino debe ser diferente a la cuenta origen.",
  CUENTA_NO_PERTENECE_USUARIO:
    "La cuenta seleccionada no pertenece al usuario autenticado.",
  USUARIO_REQUERIDO: "No se pudo identificar al usuario autenticado.",
  USUARIO_NO_AUTENTICADO:
    "Debes iniciar sesión para realizar la operación.",
  CUENTA_ORIGEN_REQUERIDA: "Selecciona la cuenta de origen.",
  CUENTA_DESTINO_REQUERIDA:
    "Ingresa el número de la cuenta destino.",
  CUENTA_ORIGEN_NO_ENCONTRADA: "No encontramos la cuenta de origen.",
  CUENTA_ORIGEN_NO_PERTENECE_USUARIO:
    "La cuenta origen no pertenece al usuario autenticado.",
  CUENTA_NO_ENCONTRADA:
    "No encontramos la cuenta destino. Verifica el número e inténtalo nuevamente.",
  CUENTA_DESTINO_NO_EXISTE:
    "No encontramos una cuenta con ese número.",
  ERROR_CARGA_CUENTAS:
    "No pudimos consultar tus cuentas. Inténtalo nuevamente.",
  ERROR_MULTI_PETICION:
    "No pudimos completar la operación de forma segura. Los cambios realizados fueron revertidos.",
  ERROR_RED:
    "No pudimos conectar con el servidor de datos. Verifica que JSON Server esté activo e inténtalo nuevamente.",
  ERROR_SERVIDOR:
    "El servidor de datos no pudo completar la operación. Inténtalo nuevamente en unos minutos.",
  DEFAULT: "No se pudo completar la operación. Inténtalo nuevamente.",
};

let confirmationOpen = false;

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

function buildSummary({
  operationLabel,
  amount,
  sourceAccountLabel,
  sourceLabel,
  destinationAccountLabel,
  destinationLabel,
  details,
}) {
  const rows = [
    sourceAccountLabel
      ? { label: sourceLabel, value: sourceAccountLabel }
      : null,
    destinationAccountLabel
      ? { label: destinationLabel, value: destinationAccountLabel }
      : null,
    ...(Array.isArray(details) ? details : []).filter(
      (detail) => detail?.label && detail?.value,
    ),
  ].filter(Boolean);

  return `
    <div class="text-left">
      <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
        ${escapeHtml(operationLabel)}
      </p>
      <p class="mt-1 text-3xl font-extrabold tracking-tight text-brand-navy tabular-nums">
        ${escapeHtml(formatOperationAmount(amount))}
      </p>
      ${
        rows.length
          ? `<dl class="mt-4 grid gap-2 rounded-2xl bg-brand-surface p-4 text-sm">
              ${rows
                .map(
                  (row) => `
                    <div class="flex items-start justify-between gap-4">
                      <dt class="shrink-0 text-brand-muted">${escapeHtml(row.label)}</dt>
                      <dd class="min-w-0 text-right font-semibold text-brand-navy">${escapeHtml(row.value)}</dd>
                    </div>`,
                )
                .join("")}
            </dl>`
          : ""
      }
      <p class="mt-3 text-xs leading-relaxed text-brand-muted">
        Revisa los datos antes de confirmar. Esta operación no se puede cancelar después.
      </p>
    </div>`;
}

export function formatOperationAmount(amount) {
  const value = Number(amount);
  return Number.isFinite(value) ? CURRENCY_FORMATTER.format(value) : "—";
}

export function getOperationErrorMessage(code) {
  return ERROR_MESSAGES[code] ?? ERROR_MESSAGES.DEFAULT;
}

/**
 * Muestra el resumen de la operación y espera la confirmación del usuario.
 *
 * @param {object} options
 * @param {string} [options.title] Título del diálogo.
 * @param {string} options.operationLabel Nombre visible de la operación.
 * @param {number|string} options.amount Monto de la operación.
 * @param {string} [options.sourceAccountLabel] Cuenta origen/destino ya formateada.
 * @param {string} [options.sourceLabel] Etiqueta de la cuenta principal.
 * @param {string} [options.destinationAccountLabel] Cuenta destino ya formateada.
 * @param {string} [options.destinationLabel] Etiqueta de la cuenta destino.
 * @param {Array<{label: string, value: string}>} [options.details] Filas adicionales.
 * @param {string} [options.confirmButtonText] Texto del botón de confirmación.
 * @param {string} [options.cancelButtonText] Texto del botón de cancelación.
 * @returns {Promise<boolean>} `true` si el usuario confirma la operación.
 */
export async function confirmOperation({
  title = "¿Confirmas la operación?",
  operationLabel = "Operación",
  amount,
  sourceAccountLabel = "",
  sourceLabel = "Cuenta origen",
  destinationAccountLabel = "",
  destinationLabel = "Cuenta destino",
  details = [],
  confirmButtonText = "Confirmar",
  cancelButtonText = "Cancelar",
} = {}) {
  if (confirmationOpen) return false;

  confirmationOpen = true;

  try {
    const { isConfirmed } = await Swal.fire({
      icon: "question",
      title,
      html: buildSummary({
        operationLabel,
        amount,
        sourceAccountLabel,
        sourceLabel,
        destinationAccountLabel,
        destinationLabel,
        details,
      }),
      showCancelButton: true,
      reverseButtons: true,
      focusCancel: true,
      allowOutsideClick: false,
      confirmButtonText,
      cancelButtonText,
      confirmButtonColor: "#032A55",
      cancelButtonColor: "#52677D",
    });

    return Boolean(isConfirmed);
  } finally {
    confirmationOpen = false;
  }
}

/**
 * Muestra un error consistente para cualquier operación.
 *
 * @param {object} options
 * @param {string} [options.title] Título del error.
 * @param {string} [options.code] Código de error devuelto por los módulos de operación.
 * @param {string} [options.message] Mensaje específico; tiene prioridad sobre el código.
 * @param {boolean} [options.rollback] Indica si se revirtieron los cambios.
 */
export async function showOperationError({
  title = "No se pudo completar la operación",
  code,
  message,
  rollback = false,
} = {}) {
  const baseMessage = message || getOperationErrorMessage(code);
  const text =
    rollback && code !== "ERROR_RED"
      ? `${baseMessage} No se descontó dinero de tu cuenta.`
      : baseMessage;

  await Swal.fire({
    icon: "error",
    title,
    text,
    confirmButtonText: "Entendido",
    confirmButtonColor: "#032A55",
  });
}

/**
 * Muestra el resultado exitoso de una operación.
 *
 * @param {object} options
 * @param {string} [options.title] Título del resultado.
 * @param {string} [options.message] Mensaje de resultado.
 * @param {number} [options.timer] Tiempo de visualización en milisegundos.
 */
export async function showOperationSuccess({
  title = "Operación realizada",
  message = "La operación se completó correctamente.",
  timer = 1800,
} = {}) {
  await Swal.fire({
    icon: "success",
    title,
    text: message,
    timer,
    showConfirmButton: false,
  });
}

/**
 * Bloquea el botón mientras se procesa una operación para evitar doble envío.
 *
 * @param {HTMLButtonElement|null} button
 * @param {boolean} isBusy
 * @param {string} [busyText]
 */
export function setButtonBusy(button, isBusy, busyText = "Procesando...") {
  if (!(button instanceof HTMLButtonElement)) return;

  if (isBusy) {
    button.dataset.originalText ??= button.textContent;
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    button.textContent = busyText;
    return;
  }

  button.disabled = false;
  button.removeAttribute("aria-busy");

  if (button.dataset.originalText !== undefined) {
    button.textContent = button.dataset.originalText;
    delete button.dataset.originalText;
  }
}

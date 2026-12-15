import Swal from "sweetalert2";

const OPERATION_MESSAGES = {
  deposit: "Esta cuenta está bloqueada y no puede realizar depósitos.",
  withdrawal: "Esta cuenta está bloqueada y no puede realizar retiros.",
  transfer: "Esta cuenta está bloqueada y no puede realizar transferencias.",
  receive: "La cuenta de destino está bloqueada y no puede recibir transferencias.",
};

export function isAccountBlocked(account) {
  return String(account?.status ?? "").trim().toLowerCase() === "blocked";
}

// Devuelve true si la cuenta puede operar.
// Si está bloqueada, muestra la alerta explicativa y devuelve false.
// operation: "deposit" | "withdrawal" | "transfer" | "receive"
export async function ensureAccountActive(account, operation = "transfer") {
  if (!isAccountBlocked(account)) return true;

  const message = OPERATION_MESSAGES[operation] ?? OPERATION_MESSAGES.transfer;
  const hint = operation === "receive" ? "" : ' Puedes desbloquearla desde "Mis cuentas".';

  await Swal.fire({
    icon: "warning",
    title: "Cuenta bloqueada",
    text: `${message}${hint}`,
    confirmButtonText: "Entendido",
    confirmButtonColor: "#032A55",
  });

  return false;
}

// Para transferencias: revisa la cuenta de origen y la de destino.
export async function ensureTransferAllowed(origin, destination) {
  if (!(await ensureAccountActive(origin, "transfer"))) return false;
  return ensureAccountActive(destination, "receive");
}

// Guard de sesión para las vistas privadas (Dashboard, Cuentas, Operaciones, Historial y Perfil).
// Uso: setSession(usuario) tras el login, await requireAuth() al entrar a cada vista privada
// y await logout() desde el botón "Cerrar sesión".
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

const SESSION_KEY = "bankSession";
const DEFAULT_LOGIN_PATH = "/index.html";

function isValidUser(user) {
  return (
    user !== null &&
    typeof user === "object" &&
    !Array.isArray(user) &&
    user.id !== undefined &&
    user.id !== null
  );
}

function readSession(storage) {
  try {
    return storage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

function removeSession(storage) {
  try {
    storage.removeItem(SESSION_KEY);
  } catch {

  }
}

export function getSession() {
  for (const storage of [sessionStorage, localStorage]) {
    const savedSession = readSession(storage);

    if (savedSession === null) continue;

    try {
      const user = JSON.parse(savedSession);

      if (isValidUser(user)) return user;
    } catch {
      // con el registro corrupto: se descarta y continua con el suguieinte
    }

    removeSession(storage);
  }

  return null;
}

export function setSession(user) {
  if (!isValidUser(user)) {
    throw new TypeError("La sesión debe incluir un usuario con id.");
  }

  const sessionUser = {
    id: user.id,
    ...(typeof user.name === "string" && { name: user.name }),
    ...(typeof user.email === "string" && { email: user.email }),
    ...(typeof user.role === "string" && { role: user.role }),
  };

  // guardamos la sesipon por pestaña
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
  removeSession(localStorage);
}

export function clearSession() {
  removeSession(sessionStorage);
  removeSession(localStorage);
}

function redirectToLogin(loginPath = DEFAULT_LOGIN_PATH) {
  window.location.replace(loginPath || DEFAULT_LOGIN_PATH);
}

export async function requireAuth(loginPath = DEFAULT_LOGIN_PATH) {
  const user = getSession();

  if (!user) {
    redirectToLogin(loginPath);
    return null;
  }

  return user;
}

export async function logout(loginPath = DEFAULT_LOGIN_PATH) {
  const result = await Swal.fire({
    title: "¿Cerrar sesión?",
    text: "Tendrás que iniciar sesión nuevamente para acceder a tu cuenta.",
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Sí, cerrar sesión",
    cancelButtonText: "Cancelar",
    reverseButtons: true,
    allowOutsideClick: false,
  });

  if (!result.isConfirmed) return false;

  clearSession();
  redirectToLogin(loginPath);
  return true;
}

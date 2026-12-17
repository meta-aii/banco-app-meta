import Swal from "sweetalert2";
import { findUserByDocument, updateUser } from "../api.js";
import {
  hashPassword,
  needsRehash,
  verifyPassword,
} from "../lib/password-hash.js";
import { setSession } from "../session.js";

const DASHBOARD_URL = "/src/pages/dashboard.html";

async function verifyUserPassword(user, password) {
  if (user?.passwordHash) {
    return verifyPassword(password, user.passwordHash);
  }

  // Compatibilidad temporal con usuarios creados antes de implementar el hash.
  if (typeof user?.password === "string") {
    return user.password === password;
  }

  return false;
}

async function upgradePasswordIfNeeded(user, password) {
  const usesLegacyPassword =
    !user?.passwordHash && typeof user?.password === "string";
  const hashIsOutdated = user?.passwordHash && needsRehash(user.passwordHash);

  if (!usesLegacyPassword && !hashIsOutdated) return;

  try {
    const passwordHash = await hashPassword(password);
    await updateUser(user.id, { passwordHash, password: null });
  } catch (error) {
    console.warn("[login] No se pudo migrar la contraseña:", error);
  }
}

const loginForm = document.getElementById("login-form");
const documentInput = document.getElementById("document");
const passwordInput = document.getElementById("password");
const submitBtn = document.getElementById("continuar");

loginForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const documentNumber = documentInput.value.trim();
  const password = passwordInput.value;

  if (!documentNumber || !password) {
    await Swal.fire({
      icon: "info",
      title: "Campos incompletos",
      text: "Ingresa tu número de documento y contraseña.",
      confirmButtonColor: "#032A55",
    });
    return;
  }

  submitBtn.disabled = true;

  try {
    const user = await findUserByDocument(documentNumber);

    const passwordMatches = await verifyUserPassword(user, password);

    if (!user || !passwordMatches) {
      await Swal.fire({
        icon: "error",
        title: "Credenciales incorrectas",
        text: "El documento o la contraseña no coinciden.",
        confirmButtonColor: "#032A55",
      });
      passwordInput.value = "";
      passwordInput.focus();
      return;
    }

    await upgradePasswordIfNeeded(user, password);

    const sessionData = {
      id: user.id,
      name: user.name ?? "",
      email: user.email ?? "",
      document: user.document,
      role: user.role ?? "customer",
      loginAt: new Date().toISOString(),
    };

    setSession(sessionData);

    await Swal.fire({
      icon: "success",
      title: "¡Bienvenido a BigBank!",
      text: sessionData.name ? `Hola, ${sessionData.name}` : "Sesión iniciada correctamente.",
      timer: 1200,
      showConfirmButton: false,
    });

    window.location.href = DASHBOARD_URL;
  } catch (error) {
    console.error("Error en login:", error);
    await Swal.fire({
      icon: "error",
      title: "Error de conexión",
      text: "No se pudo conectar con el servidor de datos (JSON Server). Verifica que esté ejecutándose.",
      confirmButtonColor: "#032A55",
    });
  } finally {
    submitBtn.disabled = false;
  }
});

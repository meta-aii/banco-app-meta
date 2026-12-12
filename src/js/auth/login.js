import Swal from "sweetalert2";
import { findUserByDocument } from "../api.js";
import { setSession } from "../session.js";

const DASHBOARD_URL = "/src/pages/dashboard.html"; 

const loginForm = document.getElementById("login-form");
const documentInput = document.getElementById("document");
const passwordInput = document.getElementById("password");
const submitBtn = document.getElementById("continuar");

loginForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  console.log("[login] Formulario enviado.");

  const documentNumber = documentInput.value.trim();
  const password = passwordInput.value;

  if (!documentNumber || !password) {
    console.log("[login] Validación fallida: faltan campos obligatorios.");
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
    console.log("[login] Buscando usuario por documento.");
    const user = await findUserByDocument(documentNumber);
    console.log(`[login] Búsqueda completada. Usuario encontrado: ${Boolean(user)}.`);

    if (!user || String(user.password) !== String(password)) {
      console.log("[login] Inicio de sesión rechazado: credenciales no válidas.");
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

    const sessionData = {
      id: user.id,
      name: user.name ?? "",
      email: user.email ?? "",
      document: user.document,
      role: user.role ?? "customer",
      loginAt: new Date().toISOString(),
    };

    setSession(sessionData);
    console.log("[login] Sesión guardada en sessionStorage.");

    await Swal.fire({
      icon: "success",
      title: "¡Bienvenido a BigBank!",
      text: sessionData.name ? `Hola, ${sessionData.name}` : "Sesión iniciada correctamente.",
      timer: 1200,
      showConfirmButton: false,
    });

    console.log("[login] Inicio de sesión exitoso. Redirigiendo al dashboard.");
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
    console.log("[login] Botón de envío habilitado.");
  }
});

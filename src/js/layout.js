// Shell compartido por las vistas privadas: valida la sesión, monta la barra
// inferior y rellena los datos básicos del usuario.
import { renderBottomNav } from "./components/bottom-nav.js";
import { requireAuth } from "./session.js";

export const user = await requireAuth("/index.html");

if (user) {
  renderBottomNav();
  document.body.classList.add("has-app-nav");

  const name = String(user.name ?? "").trim() || "Cliente BigBank";
  const initials =
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "BB";

  document.querySelectorAll("[data-user-initials]").forEach((element) => {
    element.textContent = initials;
  });

  document.querySelectorAll("[data-user-name]").forEach((element) => {
    element.textContent = name;
  });
}

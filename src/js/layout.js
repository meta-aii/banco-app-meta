// Shell compartido por las vistas privadas: valida la sesión, monta la barra
// de navegación y rellena los datos básicos del usuario.
import { renderBottomNav } from "./components/bottom-nav.js";
import { logout, requireAuth } from "./session.js";

export const user = await requireAuth("/index.html");

const LOGOUT_ICON = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="h-4 w-4 shrink-0">
    <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
    <path d="m10 17 5-5-5-5" />
    <path d="M15 12H3" />
  </svg>`;

function createLogoutMenu(name, onLogout) {
  const menu = document.createElement("div");
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", "Menú de sesión");
  menu.className =
    "animate__animated animate__fadeInDown animate__faster fixed z-[60] w-56 rounded-2xl border border-brand-border bg-brand-white p-1.5 shadow-[0_22px_50px_-20px_rgba(3,42,85,0.45)]";

  const label = document.createElement("p");
  label.className =
    "truncate px-3 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wide text-brand-muted";
  label.textContent = `Sesión de ${name}`;
  label.title = name;

  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("role", "menuitem");
  button.className =
    "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-brand-navy transition-colors duration-150 hover:bg-brand-yellow-soft focus-visible:bg-brand-yellow-soft";
  button.innerHTML = `${LOGOUT_ICON}<span>Cerrar sesión</span>`;
  button.addEventListener("click", onLogout);

  menu.append(label, button);
  return menu;
}

function setupUserMenu(avatar, name) {
  avatar.removeAttribute("aria-hidden");
  avatar.setAttribute("role", "button");
  avatar.setAttribute("tabindex", "0");
  avatar.setAttribute("aria-haspopup", "menu");
  avatar.setAttribute("aria-expanded", "false");
  avatar.setAttribute("aria-label", `Abrir menú de sesión de ${name}`);
  avatar.classList.add(
    "cursor-pointer",
    "transition-transform",
    "duration-150",
    "hover:scale-105",
  );

  let menu = null;

  const handleClose = () => closeMenu();
  const handleOutside = (event) => {
    if (menu && !menu.contains(event.target) && !avatar.contains(event.target)) {
      closeMenu();
    }
  };
  const handleKeydown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu(true);
    }
  };

  function closeMenu(restoreFocus = false) {
    if (!menu) return;

    menu.remove();
    menu = null;
    avatar.setAttribute("aria-expanded", "false");

    document.removeEventListener("click", handleOutside, true);
    document.removeEventListener("keydown", handleKeydown);
    window.removeEventListener("resize", handleClose);
    window.removeEventListener("scroll", handleClose, true);

    if (restoreFocus) avatar.focus();
  }

  function openMenu() {
    if (menu) return;

    menu = createLogoutMenu(name, () => {
      closeMenu();
      void logout("/index.html");
    });

    const rect = avatar.getBoundingClientRect();
    menu.style.top = `${Math.round(rect.bottom + 8)}px`;
    menu.style.right = `${Math.round(Math.max(12, window.innerWidth - rect.right))}px`;

    document.body.appendChild(menu);
    avatar.setAttribute("aria-expanded", "true");

    document.addEventListener("click", handleOutside, true);
    document.addEventListener("keydown", handleKeydown);
    window.addEventListener("resize", handleClose);
    window.addEventListener("scroll", handleClose, true);

    menu.querySelector("button")?.focus();
  }

  avatar.addEventListener("click", (event) => {
    event.stopPropagation();
    if (menu) closeMenu();
    else openMenu();
  });

  avatar.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (menu) closeMenu();
      else openMenu();
    }
  });
}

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
    setupUserMenu(element, name);
  });

  document.querySelectorAll("[data-user-name]").forEach((element) => {
    element.textContent = name;
  });
}

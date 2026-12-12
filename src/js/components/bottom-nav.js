// Barra de navegación compartida por las vistas privadas.
import "animate.css";

const ICONS = {
  inicio: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="h-[22px] w-[22px]">
      <path d="M3.5 10.2 12 3.5l8.5 6.7" />
      <path d="M5.5 9.5V19a1.5 1.5 0 0 0 1.5 1.5h3.25V15h3.5v5.5H17a1.5 1.5 0 0 0 1.5-1.5V9.5" />
    </svg>`,
  cuentas: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="h-[22px] w-[22px]">
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
      <path d="M3 10h18" />
      <path d="M7 15h3.5" />
    </svg>`,
  transacciones: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="h-[22px] w-[22px]">
      <path d="M4 7.5h13" />
      <path d="m14.5 5 3 2.5-3 2.5" />
      <path d="M20 16.5H7" />
      <path d="m9.5 14-3 2.5 3 2.5" />
    </svg>`,
  perfil: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="h-[22px] w-[22px]">
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>`,
};

const NAV_ITEMS = [
  { id: "inicio", label: "Inicio", href: "./dashboard.html", icon: ICONS.inicio },
  { id: "cuentas", label: "Cuentas", href: "./cuentas.html", icon: ICONS.cuentas },
  {
    id: "transacciones",
    label: "Transacciones",
    href: "./transacciones.html",
    icon: ICONS.transacciones,
  },
  { id: "perfil", label: "Perfil", href: "./perfil.html", icon: ICONS.perfil },
];

const PAGE_BY_FILE = {
  dashboard: "inicio",
  cuentas: "cuentas",
  transacciones: "transacciones",
  perfil: "perfil",
};

function getActivePage() {
  const fromBody = document.body.dataset.page;
  if (fromBody) return fromBody;

  const file = window.location.pathname.split("/").pop()?.replace(".html", "");
  return PAGE_BY_FILE[file] ?? "inicio";
}

function renderItem(item, activePage) {
  const isActive = item.id === activePage;

  return `
    <li class="min-w-0 lg:w-auto">
      <a
        href="${item.href}"
        ${isActive ? 'aria-current="page"' : ""}
        class="group flex flex-col items-center justify-center gap-1 rounded-2xl px-0.5 py-1.5 text-center transition-colors duration-200 ${
          isActive ? "text-brand-navy" : "text-brand-muted hover:text-brand-navy"
        }"
      >
        <span
          class="grid h-10 w-10 shrink-0 place-items-center rounded-2xl transition-all duration-300 ${
            isActive
              ? "-translate-y-0.5 bg-brand-yellow text-brand-navy shadow-[0_10px_22px_-10px_rgba(255,220,0,0.95)]"
              : "bg-transparent group-hover:bg-brand-surface group-active:scale-90"
          }"
        >
          ${item.icon}
        </span>
        <span data-nav-label class="w-full truncate text-[10.5px] leading-none lg:w-auto ${
          isActive ? "font-extrabold" : "font-semibold"
        }">
          ${item.label}
        </span>
      </a>
    </li>`;
}

function setupDesktopHover(nav) {
  const panel = nav.firstElementChild;
  let closeTimer;

  const open = () => {
    window.clearTimeout(closeTimer);
    nav.classList.add("is-open");
  };

  const scheduleClose = () => {
    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(() => nav.classList.remove("is-open"), 160);
  };

  panel?.addEventListener("mouseenter", open);
  panel?.addEventListener("mouseleave", scheduleClose);

  nav.addEventListener("focusin", open);
  nav.addEventListener("focusout", scheduleClose);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") nav.classList.remove("is-open");
  });
}

export function renderBottomNav() {
  document.querySelector("nav[data-app-nav]")?.remove();

  const activePage = getActivePage();

  const nav = document.createElement("nav");
  nav.dataset.appNav = "";
  nav.setAttribute("aria-label", "Navegación principal");
  nav.className =
    "pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center";

  nav.innerHTML = `
    <div class="pointer-events-auto w-full max-w-full border-t border-brand-border/80 bg-brand-white/95 p-2 shadow-[0_18px_45px_-18px_rgba(3,42,85,0.35)] backdrop-blur-md supports-[backdrop-filter]:bg-brand-white/90 lg:flex lg:h-full lg:flex-col lg:items-stretch lg:gap-1 lg:rounded-none lg:border-r lg:border-t-0 lg:border-b-0 lg:border-l-0 lg:border-brand-border/70 lg:bg-brand-white/95 lg:px-2.5 lg:py-4 lg:shadow-xs">
      <a href="./dashboard.html" data-nav-brand class="mb-8 hidden items-baseline text-[22px] font-extrabold tracking-tight text-brand-navy lg:mb-6 lg:inline-flex" aria-label="BigBank, ir al inicio">
        Big<span class="ml-1 rounded-lg bg-brand-navy px-2 py-0.5 text-brand-yellow">Bank</span>
      </a>

      <ul class="mx-auto grid w-full max-w-md grid-cols-4 items-stretch lg:mx-0 lg:flex lg:max-w-none lg:flex-col lg:gap-1">
        ${NAV_ITEMS.map((item) => renderItem(item, activePage)).join("")}
      </ul>
    </div>`;

  document.body.appendChild(nav);
  setupDesktopHover(nav);

  const panel = nav.firstElementChild;
  const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
  const entrance = isDesktop ? "animate__fadeInLeft" : "animate__fadeInUp";
  panel.classList.add("animate__animated", entrance);
  panel.style.setProperty("--animate-duration", "700ms");
  panel.style.animationTimingFunction = "cubic-bezier(0.22, 1, 0.36, 1)";

  panel.addEventListener(
    "animationend",
    (event) => {
      if (event.target !== panel) return;
      panel.classList.remove("animate__animated", entrance);
      panel.style.removeProperty("--animate-duration");
      panel.style.removeProperty("animation-timing-function");
    },
    { once: true },
  );
}

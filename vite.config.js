import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "node:path";

const root = process.cwd();
const page = (file) => resolve(root, file);

export default defineConfig({
  plugins: [tailwindcss()],
  build: {
    rollupOptions: {
      input: {
        main: page("index.html"),
        dashboard: page("src/pages/dashboard.html"),
        cuentas: page("src/pages/cuentas.html"),
        operaciones: page("src/pages/operaciones.html"),
        transacciones: page("src/pages/transacciones.html"),
        perfil: page("src/pages/perfil.html"),
        register: page("src/pages/register.html"),
      },
    },
  },
});

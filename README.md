# Banco Meta — App bancaria (demo)

Aplicación web de banca de demostración construida con **Vite** y **Tailwind CSS v4**, que consume una API simulada con **json-server**. Permite consultar usuarios, cuentas de ahorro/corriente y movimientos (depósitos, retiros y transferencias).

> **Estado:** proyecto en desarrollo. Ya existen la capa de datos (`db/db.json` + `src/js/api.js`), los estilos base y una interfaz inicial en `index.html` (pantalla de bienvenida). Las vistas de login, cuentas y movimientos están pendientes.

## Stack

| Herramienta | Uso |
| --- | --- |
| [Vite](https://vite.dev/) | Servidor de desarrollo y build |
| [Tailwind CSS v4](https://tailwindcss.com/) | Estilos y sistema de diseño |
| [json-server](https://github.com/typicode/json-server) | API REST simulada a partir de `db/db.json` |

## Requisitos

- Node.js 22.12 o superior
- npm

## Instalación

```bash
git clone https://github.com/meta-aii/banco-app-meta.git
cd app-banco-meta
git switch develop
npm install
```

## Ejecución

El proyecto necesita dos procesos, cada uno en su propia terminal: la API simulada y el frontend.

**1. API (json-server)**

```bash
npm run api
```

Queda disponible en `http://localhost:3000`.

**2. Frontend (Vite)**

```bash
npm run dev
```

Vite mostrará en consola la URL local (por defecto `http://localhost:5173`).

### Scripts disponibles

| Comando | Acción |
| --- | --- |
| `npm run dev` | Inicia el servidor de desarrollo de Vite |
| `npm run build` | Genera el build de producción en `dist/` |
| `npm run preview` | Sirve localmente el build de producción |
| `npm run api` | Levanta json-server en el puerto `3000` |

## Estructura del proyecto

```text
app-banco-meta/
├── .github/
│   └── pull_request_template.md   # Plantilla de Pull Request
├── db/
│   └── db.json                    # Datos semilla (users, accounts, transactions)
├── src/
│   ├── assets/
│   │   └── fonts/                 # Fuentes Gilroy (Light y ExtraBold)
│   ├── css/
│   │   └── styles.css             # Tailwind, fuentes, variables de marca y base
│   └── js/
│       ├── api.js                 # Cliente de la API (usuarios, cuentas, movimientos)
│       ├── config.js              # URL base de la API
│       ├── main.js                # Punto de entrada: importa los estilos
│       └── session.js             # Guard, almacenamiento y cierre de sesión
├── .gitignore                     # Archivos que no se suben al repositorio
├── index.html                     # Documento base (pantalla de bienvenida)
├── package.json                   # Dependencias y scripts
├── package-lock.json              # Versiones exactas de las dependencias
├── README.md                      # Documentación del proyecto
├── tailwind.config.js             # Tema: fuentes, colores de marca
└── vite.config.js                 # Plugin de Tailwind para Vite
```

## Configuración de la API

La URL del backend se define en `src/js/config.js`:

```js
export const API_URL = "http://localhost:3000";
```

Para apuntar a otro backend basta con cambiar esa línea.

## Endpoints disponibles

json-server expone automáticamente los recursos de `db/db.json`:

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/users` | Lista de usuarios |
| `GET` | `/users?email=...` | Busca usuario por correo |
| `GET` | `/users?document=...` | Busca usuario por documento |
| `POST` | `/users` | Crea un usuario |
| `PATCH` | `/users/:id` | Actualiza un usuario |
| `GET` | `/accounts` | Lista de cuentas |
| `GET` | `/accounts?userId=...` | Cuentas de un usuario |
| `GET` | `/accounts?number=...` | Busca cuenta por número |
| `POST` | `/accounts` | Crea una cuenta |
| `PATCH` | `/accounts/:id` | Actualiza una cuenta |
| `GET` | `/transactions` | Lista de movimientos |
| `GET` | `/transactions?accountId=...` | Movimientos de una cuenta |
| `POST` | `/transactions` | Registra un movimiento |

El cliente ya implementa estos accesos en `src/js/api.js`.

## Modelo de datos

- **users:** `id`, `name`, `document`, `birthDate`, `email`, `phone`, `password`, `role`, `createdAt`
- **accounts:** `id`, `userId`, `number`, `type` (`savings` | `current`), `balance`, `status` (`active` | `blocked`), `createdAt`
- **transactions:** `id`, `accountId`, `type` (`deposit` | `withdrawal` | `transfer_in` | `transfer_out`), `amount`, `description`, `targetAccount`, `balanceAfter`, `date`

## Usuarios de prueba

Todos usan la contraseña `Demo1234*`:

| Correo | Documento |
| --- | --- |
| `laura@correo.com` | `1000000001` |
| `carlos@correo.com` | `1000000002` |
| `andres@correo.com` | `1000000003` |
| `ana@correo.com` | `1000000004` |

## Diseño

La identidad visual se define con variables CSS en `src/css/styles.css` y se expone a Tailwind como colores `brand.*` en `tailwind.config.js` (amarillo `#FFDC00`, azul marino `#032A55`, superficies y colores de ingreso/egreso).

La tipografía es **Gilroy**, cargada con `@font-face` desde `src/assets/fonts/` (Light `300` y ExtraBold `800`), y registrada en `tailwind.config.js` como `font-gilroy`.

## Flujo de trabajo

El equipo trabaja con **Scrum** y gestiona las tareas en **Jira**.

### Ramas

| Rama | Uso | Sale de | Se une a |
| --- | --- | --- | --- |
| `main` | Versión estable | — | — |
| `develop` | Integración del sprint | `main` | `main` |
| `feature/PI-#-descripcion` | Historia o tarea | `develop` | `develop` |
| `bugfix/PI-#-descripcion` | Error encontrado durante el sprint | `develop` | `develop` |
| `hotfix/PI-#-descripcion` | Error urgente en la versión estable | `main` | `main` y `develop` |

### Cómo trabajar una tarea

```bash
git switch develop
git pull
git switch -c feature/PI-2-descripcion

# después de programar
git add .
git commit -m "PI-2 feat: descripción corta"
git push -u origin feature/PI-2-descripcion
```

Luego se abre un Pull Request hacia `develop`, que necesita al menos una aprobación antes de unirse.

### Commits

Formato: `PI-# tipo: descripción corta`

| Tipo | Cuándo usarlo |
| --- | --- |
| `feat` | Funcionalidad nueva |
| `fix` | Corrección de un error |
| `docs` | Cambios en la documentación |
| `style` | Formato del código, sin cambiar la lógica |
| `refactor` | Reorganización del código, sin cambiar el comportamiento |
| `chore` | Configuración y mantenimiento |

### Estados en Jira

| Estado | Cuándo |
| --- | --- |
| Por hacer | La tarea está en el sprint, sin empezar |
| En curso | Se creó la rama |
| En revisión | Se abrió el Pull Request |
| Listo | El Pull Request se unió |
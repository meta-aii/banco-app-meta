# Banco Meta — App bancaria (demo)

Aplicación web de banca de demostración construida con **Vite** y **Tailwind CSS v4**, que consume una API simulada con **json-server**. Permite iniciar sesión, registrarse, consultar cuentas y movimientos, abrir y administrar cuentas, y realizar operaciones bancarias básicas.

> **Estado:** primera integración estable de `develop` hacia `main`. La aplicación ya cuenta con autenticación, sesión protegida, dashboard, gestión de cuentas, historial de movimientos y pantalla de operaciones.

## Stack

| Herramienta | Uso |
| --- | --- |
| [Vite](https://vite.dev/) | Servidor de desarrollo y build |
| [Tailwind CSS v4](https://tailwindcss.com/) | Estilos y sistema de diseño |
| [json-server](https://github.com/typicode/json-server) | API REST simulada a partir de `db/db.json` |
| [SweetAlert2](https://sweetalert2.github.io/) | Alertas, confirmaciones y mensajes de resultado |
| [Animate.css](https://animate.style/) | Animaciones de interfaz |

## Requisitos

- Node.js 22.12 o superior
- npm

## Instalación

```bash
git clone [https://github.com/meta-aii/banco-app-meta.git](https://github.com/meta-aii/banco-app-meta.git)
cd banco-app-meta
git switch main
npm install
```

## Ejecución

El proyecto necesita dos procesos, cada uno en su propia terminal: la API simulada y el frontend.

**1. API (json-server)**

```bash
npm run api
```

Queda disponible en el puerto `3000`.

**2. Frontend (Vite)**

```bash
npm run dev
```

Vite mostrará en consola la URL local (por defecto `http://localhost:5173`). La pantalla inicial es el login; ingresa con tu documento y contraseña.

### Scripts disponibles

| Comando | Acción |
| --- | --- |
| `npm run dev` | Inicia el servidor de desarrollo de Vite |
| `npm run build` | Genera el build de producción en `dist/` |
| `npm run preview` | Sirve localmente el build de producción |
| `npm run api` | Levanta json-server en el puerto `3000` |

## Funcionalidades implementadas

### Autenticación y registro

- Inicio de sesión con **documento** y **contraseña**.
- Contraseñas protegidas con **PasswordLib**, un algoritmo propio de cuatro bloques que mezcla cada carácter con primos, un módulo de 32 bits y una ronda final de mezcla, implementado desde cero en `src/js/lib/password-hash.js` sin librerías criptográficas externas.
- Los usuarios creados antes del hash se migran automáticamente al iniciar sesión.
- Registro de nuevos usuarios con validación de:
  - Campos obligatorios y formato de correo.
  - Fecha de nacimiento no futura y mayoría de edad (18 años).
  - Unicidad de correo electrónico y documento.
- Creación de usuarios con rol `client` en `db/db.json`.
- Mensajes de éxito y error con SweetAlert2.

### Sesión y navegación

- Sesión almacenada en `sessionStorage` y validada en las vistas privadas con `requireAuth`.
- Redirección al login cuando no hay sesión activa.
- Menú de sesión en el avatar con cierre de sesión y confirmación.
- Navegación compartida:
  - Barra inferior en móvil.
  - Menú lateral en escritorio.
  - Secciones: **Inicio**, **Cuentas**, **Transacciones** y **Perfil**.

### Dashboard (Inicio)

- Saludo dinámico según la hora del día, nombre e iniciales del usuario.
- Saldo total consolidado y resumen de cuentas.
- Tarjetas de cuentas con estado y saldo.
- Accesos rápidos integrados a la tarjeta de saldo: **Transferir**, **Depositar**, **Retirar** e **Historial**.
- Listado de los últimos 5 movimientos del usuario.
- Estados de carga y error para la información de cuentas y actividad.

### Gestión de cuentas

- Listado de cuentas del usuario con tipo (ahorros/corriente), número enmascarado, saldo y estado.
- Detalle individual de la cuenta seleccionada con su información y movimientos.
- Bloqueo y desbloqueo de cuentas con confirmación previa y actualización inmediata.
- Apertura de cuentas nuevas de ahorros o corriente, con generación de número de cuenta único y saldo inicial en `$0`.
- Eliminación de cuentas con confirmación irreversible; también elimina los movimientos asociados a esa cuenta.
- Contador de cuentas y estados vacíos cuando no hay cuentas registradas.

### Operaciones

- Pantalla de operaciones accesible desde los accesos rápidos:
  - Depósito en cuentas propias.
  - Retiro de cuentas propias.
  - Transferencia a cuentas BigBank mediante número de cuenta.
- Validaciones de monto, saldo disponible, cuenta destino existente y cuentas diferentes.
- Validación de cuentas bloqueadas mediante `accountStatus.js`.
- Confirmación previa con SweetAlert2 antes de ejecutar la operación.
- Actualización de saldos y registro de movimientos (`deposit`, `withdrawal`, `transfer_in`, `transfer_out`).
- Redirección al dashboard después de una operación exitosa.
- Manejo de fallos multi-petición mediante compensación y reversión de cambios (ver [Consistencia y manejo de errores](#consistencia-y-manejo-de-errores-con-json-server)).

### Historial de movimientos

- Resumen de ingresos y egresos totales.
- Filtro de movimientos por todas las cuentas o por una cuenta específica.
- Agrupación de movimientos por mes.
- Filas de movimiento con descripción, cuenta asociada, fecha y monto.
- Estados de carga, vacío y error.

### Perfil

- Vista de perfil con navegación y sesión activa.
- Muestra nombre, documento, fecha de nacimiento, correo y teléfono del usuario autenticado.
- El documento es de solo lectura y no se puede editar.
- Permite actualizar correo y teléfono, valida que el correo no pertenezca a otro usuario, persiste los cambios con `PATCH` y actualiza la sesión local.
- Permite cambiar la contraseña de acceso validando la contraseña actual, confirmando la nueva y guardándola con hash mediante `PATCH`.

## Estructura del proyecto

```text
app-banco-meta/
├── .github/
│   └── pull_request_template.md   # Plantilla de Pull Request
├── db/
│   └── db.json                    # Datos semilla (users, accounts, transactions)
├── src/
│   ├── assets/
│   │   ├── favicon.png
│   │   └── fonts/                 # Fuentes Gilroy (Light y ExtraBold)
│   ├── css/
│   │   └── styles.css             # Tailwind, fuentes, variables de marca y estilos
│   ├── js/
│   │   ├── accountStatus.js       # Reglas de cuentas bloqueadas y transferencias
│   │   ├── api.js                 # Cliente de la API (usuarios, cuentas, movimientos)
│   │   ├── config.js              # URL base de la API
│   │   ├── cuentas.js             # Listado, detalle, apertura, bloqueo y eliminación de cuentas
│   │   ├── layout.js              # Shell privado: sesión, navegación y menú de usuario
│   │   ├── operaciones.js         # Formulario y ejecución de depósitos, retiros y transferencias
│   │   ├── session.js             # Guard, almacenamiento y cierre de sesión
│   │   ├── transacciones.js       # Historial, resumen y filtros de movimientos
│   │   ├── auth/
│   │   │   ├── login.js           # Inicio de sesión y migración de contraseñas
│   │   │   └── register.js        # Registro de usuarios con hash de contraseña
│   │   ├── lib/
│   │   │   └── password-hash.js   # Algoritmo propio PasswordLib
│   │   ├── components/
│   │   │   ├── bottom-nav.js      # Navegación inferior/lateral compartida
│   │   │   └── transaction-row.js # Componente reutilizable de movimiento
│   │   └── dashboard/
│   │       ├── dashboard.js       # Carga general del dashboard
│   │       ├── dashboardAccounts.js # Tarjetas de cuentas y saldo consolidado
│   │       └── dashboardActivity.js # Últimos movimientos del usuario
│   └── pages/
│       ├── cuentas.html           # Mis cuentas
│       ├── dashboard.html         # Inicio
│       ├── operaciones.html       # Depósito, retiro y transferencia
│       ├── perfil.html            # Perfil e información personal del usuario
│       ├── register.html          # Registro de usuario
│       └── transacciones.html     # Historial de movimientos
├── .gitignore                     # Archivos que no se suben al repositorio
├── index.html                     # Login / punto de entrada
├── package.json                   # Dependencias y scripts
├── package-lock.json              # Versiones exactas de las dependencias
├── README.md                      # Documentación del proyecto
├── tailwind.config.js             # Tema: fuentes y colores de marca
└── vite.config.js                 # Plugin de Tailwind para Vite
```

## Pantallas y rutas

| Pantalla | Ruta | Descripción |
| --- | --- | --- |
| Login | `/index.html` | Inicio de sesión con documento y contraseña |
| Registro | `/src/pages/register.html` | Creación de cuenta de usuario |
| Dashboard | `/src/pages/dashboard.html` | Resumen de saldo, cuentas, movimientos y accesos rápidos |
| Mis cuentas | `/src/pages/cuentas.html` | Gestión de cuentas y detalle de movimientos |
| Operaciones | `/src/pages/operaciones.html?tipo=transferencia` | Transferencia entre cuentas |
| Operaciones | `/src/pages/operaciones.html?tipo=deposito` | Depósito en cuenta propia |
| Operaciones | `/src/pages/operaciones.html?tipo=retiro` | Retiro de cuenta propia |
| Historial | `/src/pages/transacciones.html` | Movimientos, totales y filtros por cuenta |
| Perfil | `/src/pages/perfil.html` | Información personal y actualización de datos de contacto |

## Cambiar de backend

La URL base del backend está definida una sola vez en la línea 2 de `src/js/config.js`, en la constante `API_URL`. Para conectar otro backend, modifica únicamente esa línea; el resto de la aplicación consume las peticiones a través de `src/js/api.js`.

## Endpoints disponibles

json-server expone automáticamente los recursos de `db/db.json`:

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/users` | Lista de usuarios |
| `GET` | `/users?email:contains=...` | Busca usuario por correo |
| `GET` | `/users?document:contains=...` | Busca usuario por documento |
| `POST` | `/users` | Crea un usuario |
| `PATCH` | `/users/:id` | Actualiza un usuario |
| `GET` | `/accounts` | Lista de cuentas |
| `GET` | `/accounts?userId=...` | Cuentas de un usuario |
| `GET` | `/accounts?number=...` | Busca cuenta por número |
| `POST` | `/accounts` | Crea una cuenta |
| `PATCH` | `/accounts/:id` | Actualiza una cuenta |
| `DELETE` | `/accounts/:id` | Elimina una cuenta |
| `GET` | `/transactions` | Lista de movimientos |
| `GET` | `/transactions?accountId=...` | Movimientos de una cuenta |
| `POST` | `/transactions` | Registra un movimiento |
| `DELETE` | `/transactions/:id` | Elimina un movimiento |

El cliente implementa estos accesos en `src/js/api.js`. La función `deleteAccount` elimina primero los movimientos asociados a la cuenta y después la cuenta.

## Consistencia y manejo de errores con JSON Server

**Limitación:** JSON Server no maneja transacciones atómicas. Una transferencia requiere varias peticiones independientes: `PATCH` para descontar el saldo de la cuenta origen, `PATCH` para acreditar la cuenta destino y `POST` para registrar los movimientos (`transfer_out` y `transfer_in`). Si una petición falla a mitad del proceso, las anteriores ya quedaron guardadas en `db.json`.

**Solución implementada:** las operaciones se ejecutan de forma secuencial y registran el estado de cada paso (`sourceUpdated`/`originUpdated`, `destinationUpdated` y los movimientos creados). Si cualquier petición falla, el cliente ejecuta una **compensación (rollback)** antes de responder:

1. Elimina con `DELETE` los movimientos que alcanzaron a crearse.
2. Restaura con `PATCH` los saldos originales de las cuentas modificadas.
3. Devuelve el código `ERROR_MULTI_PETICION` indicando si la reversión fue completada.
4. La interfaz muestra una alerta SweetAlert2: si la reversión fue exitosa informa que los cambios fueron restaurados; si la compensación también falla informa que se contacte a soporte.

El mismo criterio se aplica a depósitos y retiros: si el `POST` del movimiento falla después de actualizar el saldo, se restaura el saldo original mediante `PATCH`.

**Alcance:** esta compensación no equivale a una transacción ACID real. Si se corta la conexión durante la propia compensación, `db.json` podría quedar inconsistente; por eso los mensajes diferencian el rollback exitoso del fallido. En un backend real conviene reemplazar estas peticiones por un único endpoint transaccional en el servidor.

## Modelo de datos

- **users:** `id`, `name`, `document`, `birthDate`, `email`, `phone`, `passwordHash`, `role`, `createdAt`
- **accounts:** `id`, `userId`, `number`, `type` (`savings` | `current`), `balance`, `status` (`active` | `blocked`), `createdAt`
- **transactions:** `id`, `accountId`, `type` (`deposit` | `withdrawal` | `transfer_in` | `transfer_out`), `amount`, `description`, `targetAccount`, `balanceAfter`, `date`

> Los datos son de demostración. Las contraseñas nuevas se almacenan con el hash propio PasswordLib (32 caracteres hexadecimales); los usuarios semilla con contraseña heredada se migran al iniciar sesión. El algoritmo es didáctico y no está auditado para producción, así que este proyecto no debe usarse con información real.

## Usuarios de prueba

El inicio de sesión se realiza con **documento** y contraseña. Todos usan la contraseña `Demo1234*`:

| Nombre | Documento | Correo |
| --- | --- | --- |
| Laura Gómez | `1000000001` | `laura@correo.com` |
| Carlos Ramírez | `1000000002` | `carlos@correo.com` |
| Andrés Gómez | `1000000003` | `andres@correo.com` |
| Ana Torres | `1000000004` | `ana@correo.com` |

## Diseño

La identidad visual se define con variables CSS en `src/css/styles.css` y se expone a Tailwind como colores `brand.*` en `tailwind.config.js` (amarillo `#FFDC00`, azul marino `#032A55`, superficies y colores de ingreso/egreso).

La tipografía es **Gilroy**, cargada con `@font-face` desde `src/assets/fonts/` (Light `300` y ExtraBold `800`), y registrada en `tailwind.config.js` como `font-gilroy`.

La interfaz es responsive: navegación inferior en móvil, menú lateral en escritorio y componentes adaptados a partir de `lg`.

## Equipo y responsabilidades

| Integrante | Responsabilidad |
| --- | --- |
| Andrés Gómez | Líder, integración final y PI-21 (confirmación, manejo de errores y comprobante) |
| Juan Esteban | PI-18 — Depósito y retiro en cuentas propias |
| Felipe Gonzales | PI-19 — Transferencia entre cuentas propias |
| Alejandro | PI-20 — Transferencia a terceros |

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
git switch -c feature/PI-18-descripcion

# después de programar
git add .
git commit -m "PI-18 feat: descripción corta"
git push -u origin feature/PI-18-descripcion
```

Luego se abre un Pull Request hacia `develop`, que necesita al menos una aprobación antes de unirse. Para la integración final, el líder integra `develop` hacia `main`.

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
